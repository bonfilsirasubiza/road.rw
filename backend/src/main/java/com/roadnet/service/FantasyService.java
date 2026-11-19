package com.roadnet.service;

import com.roadnet.dto.fantasy.FantasyInterestRequest;
import com.roadnet.dto.fantasy.FantasyInvitationCreateRequest;
import com.roadnet.dto.fantasy.FantasyInvitationRespondRequest;
import com.roadnet.dto.fantasy.FantasyReportRequest;
import com.roadnet.dto.fantasy.FantasyCategoryResponse;
import com.roadnet.dto.fantasy.FantasyExperienceRequest;
import com.roadnet.dto.fantasy.FantasyExperienceResponse;
import com.roadnet.exception.ApiException;
import com.roadnet.model.BlockRelationship;
import com.roadnet.model.Connection;
import com.roadnet.model.FeatureFlag;
import com.roadnet.model.Report;
import com.roadnet.model.Report.ReportType;
import com.roadnet.model.User;
import com.roadnet.model.enums.NotificationType;
import com.roadnet.model.enums.UserStatus;
import com.roadnet.model.fantasy.FantasyCategory;
import com.roadnet.model.fantasy.FantasyExperience;
import com.roadnet.model.fantasy.FantasyExperience.FantasyInterestPolicy;
import com.roadnet.model.fantasy.FantasyExperience.FantasyParticipationType;
import com.roadnet.model.fantasy.FantasyExperience.FantasyStatus;
import com.roadnet.model.fantasy.FantasyExperience.FantasyVisibility;
import com.roadnet.model.fantasy.FantasyInterest;
import com.roadnet.model.fantasy.FantasyInterest.FantasyInterestStatus;
import com.roadnet.model.fantasy.FantasyInvitation;
import com.roadnet.model.fantasy.FantasyInvitation.FantasyInvitationStatus;
import com.roadnet.model.fantasy.FantasySavedExperience;
import com.roadnet.repository.BlockRelationshipRepository;
import com.roadnet.repository.ConnectionRepository;
import com.roadnet.repository.FeatureFlagRepository;
import com.roadnet.repository.ReportRepository;
import com.roadnet.repository.UserRepository;
import com.roadnet.repository.fantasy.FantasyCategoryRepository;
import com.roadnet.repository.fantasy.FantasyExperienceRepository;
import com.roadnet.repository.fantasy.FantasyInterestRepository;
import com.roadnet.repository.fantasy.FantasyInvitationRepository;
import com.roadnet.repository.fantasy.FantasySavedExperienceRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Period;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * The Fantasy Centre business logic.
 *
 * <p>This is an ideas-and-invitations feature, not a marketplace: there is no
 * payment, booking, escrow or ticket anywhere in this service, and budgets are
 * always optional FRW estimates.
 *
 * <p>Safety invariants enforced here (spec §7, §9):
 * <ul>
 *   <li>Every endpoint is adult-gated server-side from {@code users.dob} (18+).</li>
 *   <li>The gated adult category additionally needs the
 *       {@code fantasy_category_adult} feature flag AND a withdrawable per-user
 *       opt-in; when the flag is off it is invisible and unusable.</li>
 *   <li>Visibility, ownership and blocks are checked in the service and in the
 *       queries themselves — never only in the UI (guards against IDOR).</li>
 *   <li>Invitations are consent-first: nothing happens without an explicit
 *       Accept, the safety screen must be confirmed, blocks cancel pending
 *       invitations, and daily send limits apply.</li>
 * </ul>
 */
@Service
public class FantasyService {

    /** Feature flag gating the adult (category 9) content. OFF by default. */
    public static final String ADULT_CATEGORY_FLAG = "fantasy_category_adult";
    private static final int ADULT_MIN_AGE = 18;
    /** Configurable-by-constant default; a real deploy moves this to settings. */
    private static final int DAILY_INVITE_LIMIT = 20;
    private static final int INVITATION_TTL_DAYS = 14;
    private static final int MAX_TAGS = 10;

    private final FantasyCategoryRepository categories;
    private final FantasyExperienceRepository experiences;
    private final FantasySavedExperienceRepository saves;
    private final FantasyInterestRepository interests;
    private final FantasyInvitationRepository invitations;
    private final ConnectionRepository connections;
    private final BlockRelationshipRepository blocks;
    private final UserRepository users;
    private final FeatureFlagRepository featureFlags;
    private final ReportRepository reports;
    private final NotificationService notificationService;
    private final AuditService auditService;

    public FantasyService(FantasyCategoryRepository categories,
                          FantasyExperienceRepository experiences,
                          FantasySavedExperienceRepository saves,
                          FantasyInterestRepository interests,
                          FantasyInvitationRepository invitations,
                          ConnectionRepository connections,
                          BlockRelationshipRepository blocks,
                          UserRepository users,
                          FeatureFlagRepository featureFlags,
                          ReportRepository reports,
                          NotificationService notificationService,
                          AuditService auditService) {
        this.categories = categories;
        this.experiences = experiences;
        this.saves = saves;
        this.interests = interests;
        this.invitations = invitations;
        this.connections = connections;
        this.blocks = blocks;
        this.users = users;
        this.featureFlags = featureFlags;
        this.reports = reports;
        this.notificationService = notificationService;
        this.auditService = auditService;
    }

    // =======================================================================
    // Gating helpers
    // =======================================================================

    public boolean adultFlagEnabled() {
        return featureFlags.findByKey(ADULT_CATEGORY_FLAG).map(FeatureFlag::isEnabled).orElse(false);
    }

    /** Server-side adult gate: an active account with a DOB proving 18+. */
    public void requireAdult(User user) {
        if (user == null) {
            throw new ApiException("Sign in to continue", HttpStatus.UNAUTHORIZED);
        }
        if (user.getStatus() != null && user.getStatus() != UserStatus.ACTIVE) {
            throw new ApiException("This account cannot use the Fantasy Centre", HttpStatus.FORBIDDEN, "ACCOUNT_RESTRICTED");
        }
        LocalDate dob = user.getDob();
        if (dob == null || Period.between(dob, LocalDate.now()).getYears() < ADULT_MIN_AGE) {
            throw new ApiException("The Fantasy Centre is for adults aged 18 and over", HttpStatus.FORBIDDEN, "ADULT_ONLY");
        }
    }

    /**
     * Non-throwing form of {@link #requireAdult(User)}, used by the Settings
     * screen so it can show the adult opt-in toggle as unavailable (rather than
     * as an error) to a minor or a restricted account.
     */
    public boolean adultEligible(User user) {
        if (user == null) return false;
        if (user.getStatus() != null && user.getStatus() != UserStatus.ACTIVE) return false;
        LocalDate dob = user.getDob();
        return dob != null && Period.between(dob, LocalDate.now()).getYears() >= ADULT_MIN_AGE;
    }

    /**
     * For the gated adult category: the flag must be on and the user must have
     * explicitly opted in. Both are required; opting in is withdrawable.
     */
    private void requireAdultCategoryAccess(User user, FantasyCategory category) {
        if (!category.isRequiresAdultGate()) return;
        if (!adultFlagEnabled()) {
            throw new ApiException("This category is not available", HttpStatus.NOT_FOUND, "CATEGORY_UNAVAILABLE");
        }
        requireAdult(user);
        if (!user.isFantasyAdultOptin()) {
            throw new ApiException("Opt in to adult experiences in Settings to see this category",
                    HttpStatus.FORBIDDEN, "ADULT_OPTIN_REQUIRED");
        }
    }

    /**
     * Whether a viewer may see gated adult-category ideas in general browse /
     * recommendations. Used as a query-level filter so gated content never
     * leaks into unfiltered listings (defence in depth alongside
     * {@link #requireAdultCategoryAccess}).
     */
    public boolean adultCategoryAccessAllowed(User user) {
        return adultFlagEnabled() && user != null && user.isFantasyAdultOptin();
    }

    // =======================================================================
    // Caching helper sets (visibility / blocks / connections)
    // =======================================================================

    /** Owner ids the viewer is actively connected to (sentinel-safe). */
    private List<Long> connectedOwnerIds(Long viewerId) {
        List<Long> ids = connections.findActiveByUserOrderByCreatedAtDesc(viewerId).stream()
                .map(c -> viewerId.equals(c.getUserAId()) ? c.getUserBId() : c.getUserAId())
                .filter(Objects::nonNull)
                .distinct()
                .collect(Collectors.toList());
        return ids.isEmpty() ? List.of(-1L) : ids;
    }

    /** Owner ids blocked in either direction (sentinel-safe for NOT IN). */
    private List<Long> blockedOwnerIds(Long viewerId) {
        Set<Long> ids = new HashSet<>();
        for (BlockRelationship b : blocks.findByBlockerUserId(viewerId)) ids.add(b.getBlockedUserId());
        for (BlockRelationship b : blocks.findByBlockedUserId(viewerId)) ids.add(b.getBlockerUserId());
        return ids.isEmpty() ? List.of(-1L) : List.copyOf(ids);
    }

    private boolean connectedBetween(Long a, Long b) {
        return connections.existsActiveConnectionBetween(a, b);
    }

    private boolean blockedEitherWay(Long a, Long b) {
        return blocks.findByBlockerUserIdAndBlockedUserId(a, b).isPresent()
                || blocks.findByBlockerUserIdAndBlockedUserId(b, a).isPresent();
    }

    // =======================================================================
    // Categories
    // =======================================================================

    /**
     * Active categories for the UI. The adult category is only listed when its
     * feature flag is enabled; the per-user opt-in gate is applied on access.
     */
    @Transactional(readOnly = true)
    public List<FantasyCategoryResponse> listCategories() {
        boolean adultOn = adultFlagEnabled();
        return categories.findByActiveTrueOrderByDisplayOrderAsc().stream()
                .filter(c -> adultOn || !c.isRequiresAdultGate())
                .map(this::toCategoryResponse)
                .toList();
    }

    private FantasyCategoryResponse toCategoryResponse(FantasyCategory c) {
        return new FantasyCategoryResponse(c.getId(), c.getSlug(), c.getName(), c.getDescription(),
                c.getDisplayOrder(), c.isRequiresApproval(), c.isRequiresAdultGate(), filtersFor(c.getSlug()));
    }

    /** Category-specific filter keys the client renders (spec §4). */
    private List<String> filtersFor(String slug) {
        return switch (slug) {
            case "romance-connection" -> List.of("setting", "duration", "group", "budget");
            case "adventure-travel" -> List.of("city", "duration", "activity", "season", "budget");
            case "identity-creative" -> List.of("field", "skill", "group", "duration");
            case "mystery-surprise" -> List.of("surprise", "duration", "who-knows", "budget");
            case "admiration-appreciation" -> List.of("occasion", "format", "duration");
            case "reconnection-memories" -> List.of("relationship", "city", "format");
            case "luxury-achievement" -> List.of("budget", "occasion", "city");
            case "emotional-experiences" -> List.of("intensity", "format", "group");
            case "adult-intimacy" -> List.of("format", "group");
            default -> List.of();
        };
    }

    private FantasyCategory requireCategory(String slug) {
        return categories.findBySlug(slug)
                .filter(FantasyCategory::isActive)
                .orElseThrow(() -> new ApiException("Unknown category: " + slug, HttpStatus.NOT_FOUND, "CATEGORY_NOT_FOUND"));
    }

    // =======================================================================
    // Browse / search / detail
    // =======================================================================

    @Transactional(readOnly = true)
    public Page<FantasyExperienceResponse> browse(User viewer, Long categoryId, String city,
                                                  String participation, String q, int page, int size) {
        requireAdult(viewer);
        if (categoryId != null) {
            FantasyCategory cat = categories.findById(categoryId)
                    .filter(FantasyCategory::isActive)
                    .orElseThrow(() -> new ApiException("Unknown category", HttpStatus.NOT_FOUND));
            requireAdultCategoryAccess(viewer, cat);
        }
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.min(50, Math.max(1, size)));
        Page<FantasyExperience> result = experiences.browse(
                viewer.getId(), FantasyStatus.PUBLISHED, FantasyVisibility.PUBLIC, FantasyVisibility.CONNECTIONS,
                connectedOwnerIds(viewer.getId()),                 blockedOwnerIds(viewer.getId()),
                categoryId,
                adultCategoryAccessAllowed(viewer),
                blankToNull(city),
                parseParticipation(participation),
                blankToNull(q),
                pageable);
        Set<Long> savedIds = savedIds(viewer.getId());
        Set<Long> interestedIds = activeInterestIds(viewer.getId());
        return result.map(e -> toResponse(e, viewer, savedIds.contains(e.getId()), interestedIds.contains(e.getId()), 0));
    }

    /**
     * Explainable recommendations (spec §10). Real signals only — shared city,
     * category affinity from what you have saved/liked, an owner you are
     * connected to, and genuine popularity. No fabricated scores are ever shown;
     * the integer is used only to order results internally.
     */
    @Transactional(readOnly = true)
    public List<Map<String, Object>> recommendations(User viewer, int limit) {
        requireAdult(viewer);
        Set<Long> savedIds = savedIds(viewer.getId());
        Set<Long> interestedIds = activeInterestIds(viewer.getId());
        Set<Long> declinedIds = declinedInvitationExperienceIds(viewer.getId());

        // Candidate pool: a broad page of live, visible ideas.
        Page<FantasyExperience> pool = experiences.browse(
                viewer.getId(), FantasyStatus.PUBLISHED, FantasyVisibility.PUBLIC, FantasyVisibility.CONNECTIONS,
                connectedOwnerIds(viewer.getId()), blockedOwnerIds(viewer.getId()),
                null, adultCategoryAccessAllowed(viewer), null, null, null,
                PageRequest.of(0, 100));
        List<FantasyExperience> candidates = pool.getContent().stream()
                .filter(e -> !e.getOwnerId().equals(viewer.getId()))
                .filter(e -> !declinedIds.contains(e.getId()))
                .toList();
        if (candidates.isEmpty()) return List.of();

        // Affinity: categories the viewer has saved or liked before.
        Map<Long, Integer> affinity = new HashMap<>();
        for (Long id : savedIds) experiences.findById(id).ifPresent(e -> affinity.merge(e.getCategory().getId(), 2, Integer::sum));
        for (Long id : interestedIds) experiences.findById(id).ifPresent(e -> affinity.merge(e.getCategory().getId(), 1, Integer::sum));

        Map<Long, Long> popularity = interests.countActiveByExperienceIds(
                        candidates.stream().map(FantasyExperience::getId).toList(), FantasyInterestStatus.ACTIVE)
                .stream().collect(Collectors.toMap(FantasyInterestRepository.ExperienceCount::getExperienceId,
                        FantasyInterestRepository.ExperienceCount::getCnt, (a, b) -> a));

        Set<Long> connected = new HashSet<>(connectedOwnerIds(viewer.getId()));
        connected.remove(-1L);
        String viewerCity = viewer.getCity() == null ? null : viewer.getCity().toLowerCase(Locale.ROOT);

        record Scored(FantasyExperience e, int score, List<String> reasons) {}
        List<Scored> scored = new ArrayList<>();
        for (FantasyExperience e : candidates) {
            List<String> reasons = new ArrayList<>();
            int score = 0;
            if (affinity.containsKey(e.getCategory().getId())) {
                reasons.add("You like " + e.getCategory().getName());
                score += affinity.get(e.getCategory().getId());
            }
            if (viewerCity != null && e.getLocationCity() != null
                    && viewerCity.equals(e.getLocationCity().toLowerCase(Locale.ROOT))) {
                reasons.add("Based in your city");
                score += 3;
            }
            if (connected.contains(e.getOwnerId())) {
                reasons.add("You're connected with the owner");
                score += 4;
            }
            long pop = popularity.getOrDefault(e.getId(), 0L);
            if (pop >= 5) {
                reasons.add("Popular with members right now");
                score += 1;
            }
            if (!reasons.isEmpty()) scored.add(new Scored(e, score, reasons));
        }
        scored.sort(Comparator.comparingInt(Scored::score).reversed());

        Set<Long> s2 = savedIds;
        Set<Long> i2 = interestedIds;
        return scored.stream()
                .limit(Math.max(1, limit))
                .map(sc -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("experience", toResponse(sc.e(), viewer, s2.contains(sc.e().getId()), i2.contains(sc.e().getId()), 0));
                    row.put("reasons", sc.reasons());
                    return row;
                })
                .toList();
    }

    /** Detail, authorized against visibility + ownership + blocks + gating. */
    @Transactional(readOnly = true)
    public FantasyExperienceResponse getDetail(User viewer, Long id) {
        requireAdult(viewer);
        FantasyExperience e = experiences.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ApiException("Experience not found", HttpStatus.NOT_FOUND, "EXPERIENCE_NOT_FOUND"));
        requireAdultCategoryAccess(viewer, e.getCategory());
        boolean isOwner = e.getOwnerId().equals(viewer.getId());
        if (!isOwner) {
            if (blockedEitherWay(viewer.getId(), e.getOwnerId())) {
                throw new ApiException("Experience not found", HttpStatus.NOT_FOUND, "EXPERIENCE_NOT_FOUND");
            }
            if (e.getStatus() != FantasyStatus.PUBLISHED) {
                throw new ApiException("Experience not found", HttpStatus.NOT_FOUND, "EXPERIENCE_NOT_FOUND");
            }
            if (!canView(viewer, e)) {
                throw new ApiException("You do not have access to this experience", HttpStatus.FORBIDDEN, "NOT_VISIBLE");
            }
        }
        boolean saved = saves.findByUserIdAndExperienceId(viewer.getId(), id).isPresent();
        boolean interested = interests.findByUserIdAndExperienceId(viewer.getId(), id)
                .map(i -> i.getStatus() == FantasyInterestStatus.ACTIVE).orElse(false);
        long interestCount = interests.countByExperienceIdAndStatus(id, FantasyInterestStatus.ACTIVE);
        return toResponse(e, viewer, saved, interested, interestCount);
    }

    private boolean canView(User viewer, FantasyExperience e) {
        return switch (e.getVisibility()) {
            case PUBLIC -> true;
            case PRIVATE -> false;
            case CONNECTIONS -> connectedBetween(viewer.getId(), e.getOwnerId());
        };
    }

    // =======================================================================
    // Create / update / lifecycle (owner)
    // =======================================================================

    @Transactional
    public FantasyExperienceResponse create(User viewer, FantasyExperienceRequest req) {
        requireAdult(viewer);
        FantasyCategory category = requireCategory(req.categorySlug());
        requireAdultCategoryAccess(viewer, category);

        FantasyExperience e = new FantasyExperience();
        e.setOwnerId(viewer.getId());
        e.setCategory(category);
        applyRequest(e, req);
        e.setStatus(initialStatus(category, req));

        // The adult category can never default to public (spec §4).
        if (category.isRequiresAdultGate() && e.getVisibility() == FantasyVisibility.PUBLIC) {
            e.setVisibility(FantasyVisibility.CONNECTIONS);
        }
        validateAgeRangeNeverUnder18(req);
        FantasyExperience saved = experiences.save(e);
        return toResponse(saved, viewer, false, false, 0);
    }

    @Transactional
    public FantasyExperienceResponse update(User viewer, Long id, FantasyExperienceRequest req) {
        requireAdult(viewer);
        FantasyExperience e = requireOwned(viewer, id);
        if (e.getStatus() == FantasyStatus.REMOVED) {
            throw new ApiException("This experience was removed by a moderator", HttpStatus.FORBIDDEN, "REMOVED");
        }
        FantasyCategory category = requireCategory(req.categorySlug());
        requireAdultCategoryAccess(viewer, category);
        e.setCategory(category);
        applyRequest(e, req);
        validateAgeRangeNeverUnder18(req);

        // Edits to a sensitive (approval-required) category re-enter review.
        if (category.isRequiresApproval() && e.getStatus() == FantasyStatus.PUBLISHED) {
            e.setStatus(FantasyStatus.PENDING_REVIEW);
        } else if (category.isRequiresAdultGate() && e.getVisibility() == FantasyVisibility.PUBLIC) {
            e.setVisibility(FantasyVisibility.CONNECTIONS);
        }
        FantasyExperience saved = experiences.save(e);
        return toResponse(saved, viewer, false, false, 0);
    }

    @Transactional
    public FantasyExperienceResponse archive(User viewer, Long id) {
        requireAdult(viewer);
        FantasyExperience e = requireOwned(viewer, id);
        e.setStatus(FantasyStatus.ARCHIVED);
        return toResponse(experiences.save(e), viewer, false, false, 0);
    }

    @Transactional
    public FantasyExperienceResponse restore(User viewer, Long id) {
        requireAdult(viewer);
        FantasyExperience e = requireOwned(viewer, id);
        // Restored drafts return to DRAFT; a previously published idea returns
        // to PUBLISHED unless its category needs re-approval.
        if (e.getCategory().isRequiresApproval()) {
            e.setStatus(FantasyStatus.PENDING_REVIEW);
        } else {
            e.setStatus(FantasyStatus.PUBLISHED);
        }
        return toResponse(experiences.save(e), viewer, false, false, 0);
    }

    /** Soft delete (owner). Content is never hard-deleted (spec §5, §8). */
    @Transactional
    public void softDelete(User viewer, Long id) {
        requireAdult(viewer);
        FantasyExperience e = requireOwned(viewer, id);
        e.setDeletedAt(LocalDateTime.now());
        experiences.save(e);
    }

    @Transactional(readOnly = true)
    public List<FantasyExperienceResponse> myExperiences(User viewer, String statusFilter) {
        requireAdult(viewer);
        List<FantasyExperience> own;
        if (statusFilter == null || statusFilter.isBlank()) {
            own = experiences.findByOwnerIdAndDeletedAtIsNullOrderByUpdatedAtDesc(viewer.getId());
        } else {
            FantasyStatus st = parseStatus(statusFilter);
            own = experiences.findByOwnerIdAndStatusAndDeletedAtIsNullOrderByUpdatedAtDesc(viewer.getId(), st);
        }
        return own.stream().map(e -> toResponse(e, viewer, false, false,
                interests.countByExperienceIdAndStatus(e.getId(), FantasyInterestStatus.ACTIVE))).toList();
    }

    private FantasyExperience requireOwned(User viewer, Long id) {
        FantasyExperience e = experiences.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ApiException("Experience not found", HttpStatus.NOT_FOUND, "EXPERIENCE_NOT_FOUND"));
        if (!e.getOwnerId().equals(viewer.getId())) {
            throw new ApiException("You can only change your own experiences", HttpStatus.FORBIDDEN, "NOT_OWNER");
        }
        return e;
    }

    private FantasyStatus initialStatus(FantasyCategory category, FantasyExperienceRequest req) {
        boolean submit = Boolean.TRUE.equals(req.saveAndPublish());
        if (!submit) return FantasyStatus.DRAFT;
        return category.isRequiresApproval() ? FantasyStatus.PENDING_REVIEW : FantasyStatus.PUBLISHED;
    }

    private void applyRequest(FantasyExperience e, FantasyExperienceRequest req) {
        e.setTitle(req.title().trim());
        e.setDescription(req.description().trim());
        e.setIntendedOutcome(req.intendedOutcome().trim());
        e.setParticipationType(parseParticipationType(req.participationType()));
        e.setMaxParticipants(req.maxParticipants());
        e.setInterestPolicy(parseInterestPolicy(req.interestPolicy()));
        e.setLocationCity(blankToNull(req.locationCity()));
        e.setLocationRegion(blankToNull(req.locationRegion()));
        e.setBudgetMinFrw(req.budgetMinFrw());
        e.setBudgetMaxFrw(req.budgetMaxFrw());
        if (req.budgetMinFrw() != null && req.budgetMaxFrw() != null && req.budgetMinFrw() > req.budgetMaxFrw()) {
            throw new ApiException("Minimum budget cannot exceed the maximum", HttpStatus.BAD_REQUEST, "INVALID_BUDGET");
        }
        e.setAvailabilityStart(req.availabilityStart());
        e.setAvailabilityEnd(req.availabilityEnd());
        e.setAvailabilityNote(blankToNull(req.availabilityNote()));
        e.setVisibility(parseVisibility(req.visibility()));
        e.setCoverImageUrl(blankToNull(req.coverImageUrl()));
        e.setCoverImageAlt(blankToNull(req.coverImageAlt()));
        if (req.tags() != null) {
            List<String> tags = req.tags().stream()
                    .filter(Objects::nonNull).map(String::trim)
                    .filter(t -> !t.isEmpty()).distinct()
                    .limit(MAX_TAGS).toList();
            e.setTags(new ArrayList<>(tags));
        }
    }

    /** Age range can never dip below 18 (encoded in tags as age:NN). Defense-in-depth. */
    private void validateAgeRangeNeverUnder18(FantasyExperienceRequest req) {
        if (req.tags() == null) return;
        for (String tag : req.tags()) {
            if (tag != null && tag.toLowerCase(Locale.ROOT).startsWith("age:")) {
                try {
                    int age = Integer.parseInt(tag.substring(4).trim());
                    if (age < ADULT_MIN_AGE) {
                        throw new ApiException("Age ranges cannot include anyone under 18", HttpStatus.BAD_REQUEST, "UNDERAGE");
                    }
                } catch (NumberFormatException ignored) {
                    // non-numeric age tag is just a tag; skip
                }
            }
        }
    }

    // =======================================================================
    // Save / unsave
    // =======================================================================

    @Transactional
    public void save(User viewer, Long experienceId) {
        requireAdult(viewer);
        requireVisibleLive(viewer, experienceId);
        if (saves.findByUserIdAndExperienceId(viewer.getId(), experienceId).isEmpty()) {
            FantasySavedExperience s = new FantasySavedExperience();
            s.setUserId(viewer.getId());
            s.setExperienceId(experienceId);
            saves.save(s);
        }
    }

    @Transactional
    public void unsave(User viewer, Long experienceId) {
        requireAdult(viewer);
        saves.deleteByUserIdAndExperienceId(viewer.getId(), experienceId);
    }

    @Transactional(readOnly = true)
    public List<FantasyExperienceResponse> listSaved(User viewer) {
        requireAdult(viewer);
        Set<Long> interested = activeInterestIds(viewer.getId());
        return saves.findByUserIdOrderByCreatedAtDesc(viewer.getId()).stream()
                .map(s -> experiences.findByIdAndDeletedAtIsNull(s.getExperienceId()))
                .filter(java.util.Optional::isPresent)
                .map(java.util.Optional::get)
                .filter(e -> e.isLive() || e.getOwnerId().equals(viewer.getId()))
                .map(e -> toResponse(e, viewer, true, interested.contains(e.getId()),
                        interests.countByExperienceIdAndStatus(e.getId(), FantasyInterestStatus.ACTIVE)))
                .toList();
    }

    // =======================================================================
    // Interest (never contacts the owner; withdrawable)
    // =======================================================================

    @Transactional
    public void expressInterest(User viewer, Long experienceId, FantasyInterestRequest req) {
        requireAdult(viewer);
        requireVisibleLive(viewer, experienceId);
        FantasyExperience e = experiences.findById(experienceId).orElseThrow();
        if (e.getOwnerId().equals(viewer.getId())) {
            throw new ApiException("You cannot express interest in your own idea", HttpStatus.BAD_REQUEST, "OWN_IDEA");
        }
        boolean visible = req == null || req.visibleToOwner() == null || req.visibleToOwner();
        FantasyInterest interest = interests.findByUserIdAndExperienceId(viewer.getId(), experienceId)
                .orElseGet(() -> {
                    FantasyInterest i = new FantasyInterest();
                    i.setUserId(viewer.getId());
                    i.setExperienceId(experienceId);
                    return i;
                });
        interest.setStatus(FantasyInterestStatus.ACTIVE);
        interest.setVisibleToOwner(visible);
        interest.setUpdatedAt(LocalDateTime.now());
        interests.save(interest);
        if (visible) {
            notificationService.createNotification(e.getOwnerId(), NotificationType.FANTASY_INTEREST_RECEIVED,
                    "Someone is interested in your idea",
                    "A member expressed interest in \u201C" + e.getTitle() + "\u201D.",
                    e.getId());
        }
    }

    @Transactional
    public void withdrawInterest(User viewer, Long experienceId) {
        requireAdult(viewer);
        interests.findByUserIdAndExperienceId(viewer.getId(), experienceId).ifPresent(i -> {
            i.setStatus(FantasyInterestStatus.WITHDRAWN);
            i.setUpdatedAt(LocalDateTime.now());
            interests.save(i);
        });
    }

    /** Owner-only: the members who expressed visible interest in their idea. */
    @Transactional(readOnly = true)
    public List<Map<String, Object>> listInterestsReceived(User owner, Long experienceId) {
        requireAdult(owner);
        requireOwned(owner, experienceId);
        return interests.findByExperienceIdAndStatus(experienceId, FantasyInterestStatus.ACTIVE).stream()
                .filter(FantasyInterest::isVisibleToOwner)
                .map(i -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("userId", i.getUserId());
                    row.put("name", users.findById(i.getUserId()).map(User::getDisplayName).orElse("A member"));
                    row.put("createdAt", i.getCreatedAt());
                    return row;
                })
                .toList();
    }

    // =======================================================================
    // Invitations (consent-first)
    // =======================================================================

    @Transactional
    public Map<String, Object> invite(User inviter, Long experienceId, FantasyInvitationCreateRequest req) {
        requireAdult(inviter);
        FantasyExperience e = experiences.findByIdAndDeletedAtIsNull(experienceId)
                .orElseThrow(() -> new ApiException("Experience not found", HttpStatus.NOT_FOUND));
        if (!e.getOwnerId().equals(inviter.getId())) {
            throw new ApiException("Only the owner can invite people to an idea", HttpStatus.FORBIDDEN, "NOT_OWNER");
        }
        if (e.getStatus() != FantasyStatus.PUBLISHED) {
            throw new ApiException("Invite people to a published idea", HttpStatus.BAD_REQUEST, "NOT_PUBLISHED");
        }
        if (req.inviteeId().equals(inviter.getId())) {
            throw new ApiException("You cannot invite yourself", HttpStatus.BAD_REQUEST, "SELF_INVITE");
        }
        User invitee = users.findById(req.inviteeId())
                .orElseThrow(() -> new ApiException("Member not found", HttpStatus.NOT_FOUND));
        if (blockedEitherWay(inviter.getId(), invitee.getId())) {
            throw new ApiException("You cannot invite this member", HttpStatus.FORBIDDEN, "BLOCKED");
        }
        // Eligibility: adults only, and respect a connections-only idea.
        if (invitee.getDob() == null || Period.between(invitee.getDob(), LocalDate.now()).getYears() < ADULT_MIN_AGE) {
            throw new ApiException("Invitations are for adults aged 18 and over", HttpStatus.FORBIDDEN, "ADULT_ONLY");
        }
        if ((e.getInterestPolicy() == FantasyInterestPolicy.CONNECTIONS_ONLY
                || e.getVisibility() == FantasyVisibility.CONNECTIONS)
                && !connectedBetween(inviter.getId(), invitee.getId())) {
            throw new ApiException("This idea is for your connections", HttpStatus.FORBIDDEN, "NOT_CONNECTED");
        }
        if (invitations.existsByExperienceIdAndInviteeIdAndStatus(experienceId, invitee.getId(), FantasyInvitationStatus.PENDING)) {
            throw new ApiException("You already invited this member", HttpStatus.BAD_REQUEST, "ALREADY_INVITED");
        }
        // Never re-invite someone who already declined this idea.
        boolean declined = invitations.findByExperienceId(experienceId).stream()
                .anyMatch(i -> i.getInviteeId().equals(invitee.getId()) && i.getStatus() == FantasyInvitationStatus.DECLINED);
        if (declined) {
            throw new ApiException("This member already declined this idea", HttpStatus.FORBIDDEN, "PREVIOUSLY_DECLINED");
        }
        // Daily rate limit.
        LocalDateTime startOfDay = LocalDate.now().atStartOfDay();
        if (invitations.countByInviterIdAndCreatedAtAfter(inviter.getId(), startOfDay) >= DAILY_INVITE_LIMIT) {
            throw new ApiException("You have reached today's invitation limit", HttpStatus.TOO_MANY_REQUESTS, "INVITE_RATE_LIMIT");
        }

        expirePendingFor(invitee.getId());

        FantasyInvitation inv = new FantasyInvitation();
        inv.setExperienceId(experienceId);
        inv.setInviterId(inviter.getId());
        inv.setInviteeId(invitee.getId());
        inv.setNote(blankToNull(req.note()));
        inv.setStatus(FantasyInvitationStatus.PENDING);
        inv.setExpiresAt(LocalDateTime.now().plusDays(INVITATION_TTL_DAYS));
        FantasyInvitation saved = invitations.save(inv);
        notificationService.createNotification(invitee.getId(), NotificationType.FANTASY_INVITATION_RECEIVED,
                "You have been invited",
                inviter.getDisplayName() + " invited you to \u201C" + e.getTitle() + "\u201D.",
                saved.getId());
        return invitationMap(saved, e.getTitle());
    }

    @Transactional
    public Map<String, Object> respond(User invitee, Long invitationId, FantasyInvitationRespondRequest req) {
        requireAdult(invitee);
        FantasyInvitation inv = invitations.findById(invitationId)
                .orElseThrow(() -> new ApiException("Invitation not found", HttpStatus.NOT_FOUND));
        if (!inv.getInviteeId().equals(invitee.getId())) {
            throw new ApiException("This invitation is not for you", HttpStatus.FORBIDDEN, "NOT_INVITED");
        }
        if (inv.getStatus() != FantasyInvitationStatus.PENDING) {
            throw new ApiException("This invitation has already been answered", HttpStatus.BAD_REQUEST, "NOT_PENDING");
        }
        if (inv.getExpiresAt() != null && inv.getExpiresAt().isBefore(LocalDateTime.now())) {
            inv.setStatus(FantasyInvitationStatus.EXPIRED);
            invitations.save(inv);
            throw new ApiException("This invitation has expired", HttpStatus.GONE, "EXPIRED");
        }
        boolean accept = Boolean.TRUE.equals(req.accept());
        if (accept) {
            // The safety/consent screen must be explicitly confirmed first.
            if (!Boolean.TRUE.equals(req.consentConfirmed())) {
                throw new ApiException("Please confirm the safety checklist to accept",
                        HttpStatus.BAD_REQUEST, "CONSENT_REQUIRED");
            }
            inv.setStatus(FantasyInvitationStatus.ACCEPTED);
            inv.setConsentConfirmedAt(LocalDateTime.now());
        } else {
            inv.setStatus(FantasyInvitationStatus.DECLINED);
        }
        inv.setRespondedAt(LocalDateTime.now());
        FantasyInvitation saved = invitations.save(inv);

        String title = experiences.findById(saved.getExperienceId()).map(FantasyExperience::getTitle).orElse("an idea");
        notificationService.createNotification(saved.getInviterId(),
                accept ? NotificationType.FANTASY_INVITATION_ACCEPTED : NotificationType.FANTASY_INVITATION_DECLINED,
                accept ? "Invitation accepted" : "Invitation declined",
                invitee.getDisplayName() + (accept ? " accepted" : " declined") + " your invitation to \u201C" + title + "\u201D.",
                saved.getId());
        return invitationMap(saved, title);
    }

    @Transactional
    public void withdrawInvitation(User inviter, Long invitationId) {
        requireAdult(inviter);
        FantasyInvitation inv = invitations.findById(invitationId)
                .orElseThrow(() -> new ApiException("Invitation not found", HttpStatus.NOT_FOUND));
        if (!inv.getInviterId().equals(inviter.getId())) {
            throw new ApiException("You can only withdraw your own invitations", HttpStatus.FORBIDDEN, "NOT_INVITER");
        }
        if (inv.getStatus() != FantasyInvitationStatus.PENDING) {
            throw new ApiException("Only a pending invitation can be withdrawn", HttpStatus.BAD_REQUEST, "NOT_PENDING");
        }
        inv.setStatus(FantasyInvitationStatus.WITHDRAWN);
        inv.setRespondedAt(LocalDateTime.now());
        FantasyInvitation saved = invitations.save(inv);
        String title = experiences.findById(saved.getExperienceId()).map(FantasyExperience::getTitle).orElse("an idea");
        notificationService.createNotification(saved.getInviteeId(), NotificationType.FANTASY_INVITATION_WITHDRAWN,
                "Invitation withdrawn",
                "The invitation to \u201C" + title + "\u201D was withdrawn.", saved.getId());
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listInvitationsReceived(User invitee) {
        requireAdult(invitee);
        expirePendingFor(invitee.getId());
        return invitations.findByInviteeIdOrderByCreatedAtDesc(invitee.getId()).stream()
                .map(i -> invitationMap(i, titleFor(i.getExperienceId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listInvitationsSent(User inviter) {
        requireAdult(inviter);
        return invitations.findByInviterIdOrderByCreatedAtDesc(inviter.getId()).stream()
                .map(i -> invitationMap(i, titleFor(i.getExperienceId())))
                .toList();
    }

    private void expirePendingFor(Long inviteeId) {
        invitations.findByInviteeIdOrderByCreatedAtDesc(inviteeId).stream()
                .filter(i -> i.getStatus() == FantasyInvitationStatus.PENDING)
                .filter(i -> i.getExpiresAt() != null && i.getExpiresAt().isBefore(LocalDateTime.now()))
                .forEach(i -> {
                    i.setStatus(FantasyInvitationStatus.EXPIRED);
                    invitations.save(i);
                });
    }

    private Set<Long> declinedInvitationExperienceIds(Long userId) {
        return invitations.findByInviteeIdOrderByCreatedAtDesc(userId).stream()
                .filter(i -> i.getStatus() == FantasyInvitationStatus.DECLINED)
                .map(FantasyInvitation::getExperienceId)
                .collect(Collectors.toSet());
    }

    private Map<String, Object> invitationMap(FantasyInvitation i, String title) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", i.getId());
        m.put("experienceId", i.getExperienceId());
        m.put("experienceTitle", title);
        m.put("inviterId", i.getInviterId());
        m.put("inviterName", users.findById(i.getInviterId()).map(User::getDisplayName).orElse("A member"));
        m.put("inviteeId", i.getInviteeId());
        m.put("inviteeName", users.findById(i.getInviteeId()).map(User::getDisplayName).orElse("A member"));
        m.put("note", i.getNote());
        m.put("status", i.getStatus().name());
        m.put("consentConfirmedAt", i.getConsentConfirmedAt());
        m.put("respondedAt", i.getRespondedAt());
        m.put("expiresAt", i.getExpiresAt());
        m.put("createdAt", i.getCreatedAt());
        m.put("safetyNotice", "Meet in a public place, tell a friend where you are going, and remember you can "
                + "leave at any time. Gifts or payments never imply consent.");
        return m;
    }

    private String titleFor(Long experienceId) {
        return experiences.findById(experienceId).map(FantasyExperience::getTitle).orElse("an idea");
    }

    // =======================================================================
    // Reporting (feeds the existing report queue)
    // =======================================================================

    @Transactional
    public void reportExperience(User reporter, Long experienceId, FantasyReportRequest req) {
        requireAdult(reporter);
        if (!experiences.findByIdAndDeletedAtIsNull(experienceId).isPresent()) {
            throw new ApiException("Experience not found", HttpStatus.NOT_FOUND);
        }
        reports.save(new Report(reporter.getId(), ReportType.FANTASY_EXPERIENCE, experienceId, req.reason().trim()));
    }

    @Transactional
    public void reportInvitation(User reporter, Long invitationId, FantasyReportRequest req) {
        requireAdult(reporter);
        if (!invitations.findById(invitationId).isPresent()) {
            throw new ApiException("Invitation not found", HttpStatus.NOT_FOUND);
        }
        reports.save(new Report(reporter.getId(), ReportType.FANTASY_INVITATION, invitationId, req.reason().trim()));
    }

    // =======================================================================
    // Adult opt-in (withdrawable)
    // =======================================================================

    @Transactional
    public boolean setAdultOptIn(User user, boolean optIn) {
        requireAdult(user);
        user.setFantasyAdultOptin(optIn);
        user.setFantasyAdultOptinAt(optIn ? LocalDateTime.now() : null);
        users.save(user);
        return optIn;
    }

    // =======================================================================
    // Admin: moderation, category management, adult flag
    // =======================================================================

    @Transactional(readOnly = true)
    public List<FantasyExperienceResponse> moderationQueue() {
        return experiences.findByStatusOrderByCreatedAtAsc(FantasyStatus.PENDING_REVIEW).stream()
                .map(e -> toResponse(e, null, false, false,
                        interests.countByExperienceIdAndStatus(e.getId(), FantasyInterestStatus.ACTIVE)))
                .toList();
    }

    @Transactional
    public FantasyExperienceResponse moderate(User admin, Long id, boolean approve, String reason, String ip) {
        FantasyExperience e = experiences.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ApiException("Experience not found", HttpStatus.NOT_FOUND));
        e.setReviewedByAdminId(admin.getId());
        e.setReviewedAt(LocalDateTime.now());
        e.setModerationReason(blankToNull(reason));
        e.setStatus(approve ? FantasyStatus.PUBLISHED : FantasyStatus.REJECTED);
        FantasyExperience saved = experiences.save(e);
        auditService.record(admin.getId(), approve ? "FANTASY_APPROVE" : "FANTASY_REJECT",
                "FANTASY_EXPERIENCE", String.valueOf(id), null, Map.of("status", saved.getStatus().name()), ip);
        notificationService.createNotification(e.getOwnerId(),
                approve ? NotificationType.FANTASY_EXPERIENCE_APPROVED : NotificationType.FANTASY_EXPERIENCE_REJECTED,
                approve ? "Your idea was approved" : "Your idea was not approved",
                approve ? "\u201C" + e.getTitle() + "\u201D is now published."
                        : "\u201C" + e.getTitle() + "\u201D was not approved." + (reason == null ? "" : " Reason: " + reason),
                e.getId());
        return toResponse(saved, admin, false, false, 0);
    }

    @Transactional
    public FantasyExperienceResponse remove(User admin, Long id, String reason, String ip) {
        FantasyExperience e = experiences.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ApiException("Experience not found", HttpStatus.NOT_FOUND));
        FantasyStatus before = e.getStatus();
        e.setStatus(FantasyStatus.REMOVED);
        e.setReviewedByAdminId(admin.getId());
        e.setReviewedAt(LocalDateTime.now());
        e.setModerationReason(blankToNull(reason));
        FantasyExperience saved = experiences.save(e);
        auditService.record(admin.getId(), "FANTASY_REMOVE", "FANTASY_EXPERIENCE", String.valueOf(id),
                Map.of("status", before.name()), Map.of("status", FantasyStatus.REMOVED.name()), ip);
        return toResponse(saved, admin, false, false, 0);
    }

    @Transactional
    public FantasyExperienceResponse restoreAsAdmin(User admin, Long id, String ip) {
        FantasyExperience e = experiences.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ApiException("Experience not found", HttpStatus.NOT_FOUND));
        FantasyStatus target = e.getCategory().isRequiresApproval() ? FantasyStatus.PENDING_REVIEW : FantasyStatus.PUBLISHED;
        e.setStatus(target);
        FantasyExperience saved = experiences.save(e);
        auditService.record(admin.getId(), "FANTASY_RESTORE", "FANTASY_EXPERIENCE", String.valueOf(id),
                Map.of("status", FantasyStatus.REMOVED.name()), Map.of("status", target.name()), ip);
        return toResponse(saved, admin, false, false, 0);
    }

    @Transactional
    public void setAdultCategoryFlag(User admin, boolean enabled, String ip) {
        FeatureFlag flag = featureFlags.findByKey(ADULT_CATEGORY_FLAG).orElseGet(() -> {
            FeatureFlag f = new FeatureFlag();
            f.setKey(ADULT_CATEGORY_FLAG);
            f.setDescription("Enables the gated adult Fantasy Centre category (requires per-user opt-in).");
            return f;
        });
        boolean before = flag.isEnabled();
        flag.setEnabled(enabled);
        featureFlags.save(flag);
        auditService.record(admin.getId(), enabled ? "FANTASY_ADULT_FLAG_ON" : "FANTASY_ADULT_FLAG_OFF",
                "FEATURE_FLAG", ADULT_CATEGORY_FLAG, Map.of("enabled", before), Map.of("enabled", enabled), ip);
    }

    // =======================================================================
    // Mapping / parsing helpers
    // =======================================================================

    private FantasyExperienceResponse toResponse(FantasyExperience e, User viewer,
                                                 boolean saved, boolean interested, long interestCount) {
        boolean isOwner = viewer != null && e.getOwnerId().equals(viewer.getId());
        String ownerName = isOwner && viewer != null ? viewer.getDisplayName()
                : users.findById(e.getOwnerId()).map(User::getDisplayName).orElse("A member");
        return new FantasyExperienceResponse(
                e.getId(),
                e.getCategory().getSlug(),
                e.getCategory().getName(),
                e.getCategory().isRequiresApproval(),
                e.getTitle(),
                e.getDescription(),
                e.getIntendedOutcome(),
                e.getParticipationType().name(),
                e.getMaxParticipants(),
                e.getInterestPolicy().name(),
                e.getLocationCity(),
                e.getLocationRegion(),
                e.getBudgetMinFrw(),
                e.getBudgetMaxFrw(),
                e.getAvailabilityStart(),
                e.getAvailabilityEnd(),
                e.getAvailabilityNote(),
                e.getVisibility().name(),
                e.getStatus().name(),
                e.getCoverImageUrl(),
                e.getCoverImageAlt(),
                e.getTags(),
                e.getOwnerId(),
                ownerName,
                isOwner,
                saved,
                interested,
                interestCount,
                isOwner,
                isOwner && e.getStatus() == FantasyStatus.PUBLISHED,
                e.getModerationReason(),
                e.getCreatedAt(),
                e.getUpdatedAt());
    }

    private void requireVisibleLive(User viewer, Long experienceId) {
        FantasyExperience e = experiences.findByIdAndDeletedAtIsNull(experienceId)
                .orElseThrow(() -> new ApiException("Experience not found", HttpStatus.NOT_FOUND, "EXPERIENCE_NOT_FOUND"));
        requireAdultCategoryAccess(viewer, e.getCategory());
        if (e.getStatus() != FantasyStatus.PUBLISHED) {
            throw new ApiException("Experience not found", HttpStatus.NOT_FOUND, "EXPERIENCE_NOT_FOUND");
        }
        if (blockedEitherWay(viewer.getId(), e.getOwnerId())) {
            throw new ApiException("Experience not found", HttpStatus.NOT_FOUND, "EXPERIENCE_NOT_FOUND");
        }
        if (!canView(viewer, e)) {
            throw new ApiException("You do not have access to this experience", HttpStatus.FORBIDDEN, "NOT_VISIBLE");
        }
    }

    private Set<Long> savedIds(Long userId) {
        return saves.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(FantasySavedExperience::getExperienceId).collect(Collectors.toSet());
    }

    private Set<Long> activeInterestIds(Long userId) {
        return interests.findByUserIdAndStatus(userId, FantasyInterestStatus.ACTIVE).stream()
                .map(FantasyInterest::getExperienceId).collect(Collectors.toSet());
    }

    private static String blankToNull(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }

    private static FantasyVisibility parseVisibility(String v) {
        try {
            return FantasyVisibility.valueOf(v.trim().toUpperCase(Locale.ROOT));
        } catch (Exception ex) {
            throw new ApiException("Invalid visibility", HttpStatus.BAD_REQUEST, "INVALID_VISIBILITY");
        }
    }

    private static FantasyParticipationType parseParticipationType(String p) {
        try {
            return FantasyParticipationType.valueOf(p.trim().toUpperCase(Locale.ROOT));
        } catch (Exception ex) {
            throw new ApiException("Invalid participation type", HttpStatus.BAD_REQUEST, "INVALID_PARTICIPATION");
        }
    }

    private static FantasyParticipationType parseParticipation(String p) {
        if (p == null || p.isBlank()) return null;
        return parseParticipationType(p);
    }

    private static FantasyInterestPolicy parseInterestPolicy(String p) {
        if (p == null || p.isBlank()) return FantasyInterestPolicy.ANY_VERIFIED_ADULT;
        try {
            return FantasyInterestPolicy.valueOf(p.trim().toUpperCase(Locale.ROOT));
        } catch (Exception ex) {
            return FantasyInterestPolicy.ANY_VERIFIED_ADULT;
        }
    }

    private static FantasyStatus parseStatus(String s) {
        try {
            return FantasyStatus.valueOf(s.trim().toUpperCase(Locale.ROOT));
        } catch (Exception ex) {
            throw new ApiException("Invalid status filter", HttpStatus.BAD_REQUEST, "INVALID_STATUS");
        }
    }
}
