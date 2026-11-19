package com.roadnet.service;

import com.roadnet.dto.fantasy.FantasyMatchResponse;
import com.roadnet.exception.ApiException;
import com.roadnet.model.Report;
import com.roadnet.model.User;
import com.roadnet.model.UserBlock;
import com.roadnet.model.enums.UserStatus;
import com.roadnet.model.fantasy.FantasyMatch;
import com.roadnet.model.fantasy.FantasyProfile;
import com.roadnet.repository.BlockRelationshipRepository;
import com.roadnet.repository.ConnectionRepository;
import com.roadnet.repository.ReportRepository;
import com.roadnet.repository.UserBlockRepository;
import com.roadnet.repository.UserRepository;
import com.roadnet.repository.fantasy.FantasyMatchRepository;
import com.roadnet.repository.fantasy.FantasyProfileRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.Period;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Explainable fantasy matching.
 *
 * <p>Hard eligibility (age, account status, blocks, profile pause/visibility,
 * stated boundaries) is applied before any scoring. Consent is never inferred
 * from a score: a match only orders candidates and never authorises contact.
 * Weights are configurable under {@code roadnet.fantasy.match.*}.
 */
@Service
public class FantasyMatchingService {

    private static final int ADULT_MIN_AGE = 18;
    private static final int MAX_CANDIDATES = 200;

    private final FantasyMatchRepository matches;
    private final FantasyProfileRepository profiles;
    private final UserRepository users;
    private final UserBlockRepository userBlocks;
    private final BlockRelationshipRepository blockRelationships;
    private final ConnectionRepository connections;
    private final ReportRepository reports;
    private final FantasyService fantasy;

    private final double interestsWeight;
    private final double categoriesWeight;
    private final double experienceWeight;
    private final double intentionWeight;
    private final double lifestyleWeight;
    private final double availabilityWeight;
    private final double otherWeight;
    private final int minScore;

    public FantasyMatchingService(FantasyMatchRepository matches,
                                  FantasyProfileRepository profiles,
                                  UserRepository users,
                                  UserBlockRepository userBlocks,
                                  BlockRelationshipRepository blockRelationships,
                                  ConnectionRepository connections,
                                  ReportRepository reports,
                                  FantasyService fantasy,
                                  @Value("${roadnet.fantasy.match.interests:25}") double interestsWeight,
                                  @Value("${roadnet.fantasy.match.categories:20}") double categoriesWeight,
                                  @Value("${roadnet.fantasy.match.experience-preferences:15}") double experienceWeight,
                                  @Value("${roadnet.fantasy.match.relationship-intentions:15}") double intentionWeight,
                                  @Value("${roadnet.fantasy.match.lifestyle:10}") double lifestyleWeight,
                                  @Value("${roadnet.fantasy.match.availability:5}") double availabilityWeight,
                                  @Value("${roadnet.fantasy.match.other:10}") double otherWeight,
                                  @Value("${roadnet.fantasy.match.min-score:20}") int minScore) {
        this.matches = matches;
        this.profiles = profiles;
        this.users = users;
        this.userBlocks = userBlocks;
        this.blockRelationships = blockRelationships;
        this.connections = connections;
        this.reports = reports;
        this.fantasy = fantasy;
        this.interestsWeight = interestsWeight;
        this.categoriesWeight = categoriesWeight;
        this.experienceWeight = experienceWeight;
        this.intentionWeight = intentionWeight;
        this.lifestyleWeight = lifestyleWeight;
        this.availabilityWeight = availabilityWeight;
        this.otherWeight = otherWeight;
        this.minScore = minScore;
    }

    @Transactional(readOnly = true)
    public List<FantasyMatchResponse> list(User viewer) {
        fantasy.requireAdult(viewer);
        return matches.findByUserIdAndStatusNotOrderByScoreDescUpdatedAtDesc(
                        viewer.getId(), FantasyMatch.MatchStatus.HIDDEN).stream()
                .map(m -> toResponse(viewer, m))
                .filter(Objects::nonNull)
                .toList();
    }

    @Transactional
    public List<FantasyMatchResponse> refresh(User viewer) {
        fantasy.requireAdult(viewer);
        FantasyProfile mine = profiles.findByUserId(viewer.getId()).orElseThrow(() ->
                new ApiException("Create your fantasy profile to see matches",
                        HttpStatus.BAD_REQUEST, "PROFILE_REQUIRED"));
        if (mine.isPaused()) {
            throw new ApiException("Resume your profile to refresh matches",
                    HttpStatus.BAD_REQUEST, "PROFILE_PAUSED");
        }

        Set<Long> kept = matches.findByUserIdOrderByScoreDescUpdatedAtDesc(viewer.getId()).stream()
                .filter(m -> m.getStatus() == FantasyMatch.MatchStatus.SAVED
                        || m.getStatus() == FantasyMatch.MatchStatus.HIDDEN)
                .map(FantasyMatch::getMatchedUserId)
                .collect(Collectors.toSet());
        matches.deleteByUserIdAndStatus(viewer.getId(), FantasyMatch.MatchStatus.ACTIVE);

        Set<Long> blocked = blockedIds(viewer.getId());
        Set<String> viewerTopics = topics(mine);
        String viewerCity = lower(viewer.getCity());
        String viewerCountry = viewer.getCountry() == null ? null : viewer.getCountry().getName();

        record Scored(User user, FantasyProfile profile, int score, List<String> reasons) {}
        List<Scored> scored = new ArrayList<>();

        for (FantasyProfile candidate : profiles.findByActiveTrueAndPausedFalse()) {
            if (candidate.getUserId().equals(viewer.getId())) continue;
            if (candidate.getVisibility() == FantasyProfile.FantasyProfileVisibility.PRIVATE) continue;
            if (kept.contains(candidate.getUserId()) || blocked.contains(candidate.getUserId())) continue;
            if (candidate.getBoundaryRules().stream()
                    .filter(Objects::nonNull)
                    .map(s -> s.toLowerCase(Locale.ROOT))
                    .anyMatch(viewerTopics::contains)) continue;
            Set<String> candidateTopics = topics(candidate);
            if (mine.getBoundaryRules().stream()
                    .filter(Objects::nonNull)
                    .map(s -> s.toLowerCase(Locale.ROOT))
                    .anyMatch(candidateTopics::contains)) continue;

            User other = users.findById(candidate.getUserId()).orElse(null);
            if (other == null || other.getStatus() != UserStatus.ACTIVE) continue;
            if (other.getDob() == null
                    || Period.between(other.getDob(), LocalDate.now()).getYears() < ADULT_MIN_AGE) continue;

            List<String> reasons = new ArrayList<>();
            double total = 0;

            double sharedInterests = jaccard(mine.getInterests(), candidate.getInterests());
            if (sharedInterests > 0) {
                reasons.add(sharedInterests(mine.getInterests(), candidate.getInterests()) + " shared interests");
            }
            total += sharedInterests * interestsWeight;

            double sharedCategories = jaccard(mine.getCategorySlugs(), candidate.getCategorySlugs());
            if (sharedCategories > 0) {
                reasons.add(sharedCategories(mine.getCategorySlugs(), candidate.getCategorySlugs()) + " shared categories");
            }
            total += sharedCategories * categoriesWeight;

            double experienceSimilarity = jaccard(
                    tokens(mine.getDesiredExperiences(), mine.getPreferredActivities()),
                    tokens(candidate.getDesiredExperiences(), candidate.getPreferredActivities()));
            if (experienceSimilarity >= 0.15) {
                reasons.add("Similar experience preferences");
            }
            total += experienceSimilarity * experienceWeight;

            boolean sameIntention = notBlank(mine.getConnectionIntention())
                    && mine.getConnectionIntention().equalsIgnoreCase(
                            candidate.getConnectionIntention() == null ? null : candidate.getConnectionIntention());
            if (sameIntention) reasons.add("Similar connection intentions");
            double intentionSignal = sameIntention ? 1.0
                    : (notBlank(mine.getConnectionIntention()) && notBlank(candidate.getConnectionIntention()) ? 0.2 : 0.5);
            total += intentionSignal * intentionWeight;

            double lifestyle = 0;
            if (viewerCity != null && viewerCity.equals(lower(other.getCity()))) {
                lifestyle = 1.0;
                reasons.add("Both based in " + other.getCity());
            } else if (viewerCountry != null && other.getCountry() != null
                    && viewerCountry.equals(other.getCountry().getName())) {
                lifestyle = 0.5;
            }
            total += lifestyle * lifestyleWeight;

            double readiness = readinessCompatibility(mine.getExplorationReadiness(),
                    candidate.getExplorationReadiness());
            if (readiness >= 1.0) reasons.add("At a similar exploration stage");
            total += readiness * availabilityWeight;

            double otherSignal = (completeness(mine) + completeness(candidate)) / 200.0;
            if (connections.existsActiveConnectionBetween(viewer.getId(), other.getId())) {
                otherSignal = Math.min(1.0, otherSignal + 0.15);
                reasons.add("You're already connected");
            }
            total += otherSignal * otherWeight;

            double weightSum = interestsWeight + categoriesWeight + experienceWeight + intentionWeight
                    + lifestyleWeight + availabilityWeight + otherWeight;
            int score = weightSum <= 0 ? 0 : (int) Math.round((total / weightSum) * 100.0);
            if (score >= minScore && !reasons.isEmpty()) {
                scored.add(new Scored(other, candidate, Math.min(100, score), reasons));
            }
        }

        scored.sort((a, b) -> Integer.compare(b.score(), a.score()));
        List<FantasyMatch> saved = new ArrayList<>();
        scored.stream().limit(50).forEach(row -> {
            FantasyMatch match = new FantasyMatch();
            match.setUserId(viewer.getId());
            match.setMatchedUserId(row.user().getId());
            match.setScore(row.score());
            match.setReasons(String.join("\n", row.reasons()));
            match.setStatus(FantasyMatch.MatchStatus.ACTIVE);
            saved.add(matches.save(match));
        });
        return saved.stream().map(m -> toResponse(viewer, m)).filter(Objects::nonNull).toList();
    }

    @Transactional
    public FantasyMatchResponse save(User viewer, Long id) {
        fantasy.requireAdult(viewer);
        FantasyMatch match = requireOwned(viewer, id);
        match.setStatus(FantasyMatch.MatchStatus.SAVED);
        return toResponse(viewer, matches.save(match));
    }

    @Transactional
    public void hide(User viewer, Long id) {
        fantasy.requireAdult(viewer);
        FantasyMatch match = requireOwned(viewer, id);
        match.setStatus(FantasyMatch.MatchStatus.HIDDEN);
        matches.save(match);
    }

    @Transactional
    public void remove(User viewer, Long id) {
        fantasy.requireAdult(viewer);
        matches.delete(requireOwned(viewer, id));
    }

    /** Blocking from a match also removes both directions and any pending contact. */
    @Transactional
    public void block(User viewer, Long matchedUserId) {
        fantasy.requireAdult(viewer);
        if (matchedUserId == null || matchedUserId.equals(viewer.getId())) {
            throw new ApiException("Choose a member to block", HttpStatus.BAD_REQUEST, "INVALID_MEMBER");
        }
        users.findById(matchedUserId).orElseThrow(() ->
                new ApiException("Member not found", HttpStatus.NOT_FOUND, "MEMBER_NOT_FOUND"));
        if (!userBlocks.existsByBlockerIdAndBlockedId(viewer.getId(), matchedUserId)) {
            userBlocks.save(new UserBlock(viewer.getId(), matchedUserId));
        }
        if (blockRelationships.findByBlockerUserIdAndBlockedUserId(viewer.getId(), matchedUserId).isEmpty()) {
            com.roadnet.model.BlockRelationship block = new com.roadnet.model.BlockRelationship();
            block.setBlockerUserId(viewer.getId());
            block.setBlockedUserId(matchedUserId);
            blockRelationships.save(block);
        }
        matches.findByUserIdAndMatchedUserId(viewer.getId(), matchedUserId).ifPresent(matches::delete);
        matches.findByUserIdAndMatchedUserId(matchedUserId, viewer.getId()).ifPresent(matches::delete);
    }

    @Transactional
    public void report(User viewer, Long matchedUserId, String reason) {
        fantasy.requireAdult(viewer);
        if (matchedUserId == null || matchedUserId.equals(viewer.getId())) {
            throw new ApiException("Choose a member to report", HttpStatus.BAD_REQUEST, "INVALID_MEMBER");
        }
        if (reason == null || reason.isBlank()) {
            throw new ApiException("Tell us what happened", HttpStatus.BAD_REQUEST, "REASON_REQUIRED");
        }
        users.findById(matchedUserId).orElseThrow(() ->
                new ApiException("Member not found", HttpStatus.NOT_FOUND, "MEMBER_NOT_FOUND"));
        reports.save(new Report(viewer.getId(), Report.ReportType.USER, matchedUserId, reason.trim()));
    }

    /** Resolves the member behind a match id, scoped to the caller's own matches. */
    @Transactional(readOnly = true)
    public Long matchedUserId(User viewer, Long matchId) {
        fantasy.requireAdult(viewer);
        return requireOwned(viewer, matchId).getMatchedUserId();
    }

    private FantasyMatch requireOwned(User viewer, Long id) {
        return matches.findByIdAndUserId(id, viewer.getId()).orElseThrow(() ->
                new ApiException("Match not found", HttpStatus.NOT_FOUND, "MATCH_NOT_FOUND"));
    }

    private FantasyMatchResponse toResponse(User viewer, FantasyMatch match) {
        User other = users.findById(match.getMatchedUserId()).orElse(null);
        if (other == null) return null;
        List<String> reasons = match.getReasons() == null || match.getReasons().isBlank()
                ? List.of() : Arrays.stream(match.getReasons().split("\n")).filter(s -> !s.isBlank()).toList();
        return new FantasyMatchResponse(match.getId(), other.getId(), other.getDisplayName(),
                other.getUsername(), other.getCity(), other.shouldHidePhotos() ? null : other.getProfileImage(),
                match.getScore(), reasons, match.getStatus().name(), match.getCreatedAt());
    }

    private Set<Long> blockedIds(Long viewerId) {
        Set<Long> ids = new HashSet<>();
        userBlocks.findByBlockerIdOrBlockedId(viewerId, viewerId)
                .forEach(b -> ids.add(b.getBlockerId().equals(viewerId) ? b.getBlockedId() : b.getBlockerId()));
        for (var b : blockRelationships.findByBlockerUserId(viewerId)) ids.add(b.getBlockedUserId());
        for (var b : blockRelationships.findByBlockedUserId(viewerId)) ids.add(b.getBlockerUserId());
        return ids;
    }

    private static Set<String> topics(FantasyProfile profile) {
        Set<String> topics = new LinkedHashSet<>();
        profile.getInterests().forEach(i -> topics.add(i.toLowerCase(Locale.ROOT)));
        profile.getCategorySlugs().forEach(c -> topics.add(c.toLowerCase(Locale.ROOT)));
        return topics;
    }

    private static int sharedInterests(List<String> a, List<String> b) {
        Set<String> x = a.stream().map(s -> s.toLowerCase(Locale.ROOT)).collect(Collectors.toSet());
        return (int) b.stream().map(s -> s.toLowerCase(Locale.ROOT)).filter(x::contains).count();
    }

    private static int sharedCategories(List<String> a, List<String> b) {
        return sharedInterests(a, b);
    }

    private static double jaccard(List<String> a, List<String> b) {
        if (a == null || b == null || a.isEmpty() || b.isEmpty()) return 0;
        Set<String> x = a.stream().map(s -> s.toLowerCase(Locale.ROOT)).collect(Collectors.toSet());
        Set<String> y = b.stream().map(s -> s.toLowerCase(Locale.ROOT)).collect(Collectors.toSet());
        Set<String> intersection = new HashSet<>(x);
        intersection.retainAll(y);
        Set<String> union = new HashSet<>(x);
        union.addAll(y);
        return union.isEmpty() ? 0 : (double) intersection.size() / union.size();
    }

    private static List<String> tokens(String... parts) {
        List<String> tokens = new ArrayList<>();
        for (String part : parts) {
            if (part == null) continue;
            for (String token : part.toLowerCase(Locale.ROOT).split("[^a-z0-9]+")) {
                if (token.length() > 3 && !STOP_WORDS.contains(token)) tokens.add(token);
            }
        }
        return tokens;
    }

    private static final Set<String> STOP_WORDS = Set.of(
            "with", "that", "this", "from", "have", "want", "would", "like", "someone",
            "something", "experience", "experiences", "share", "shared", "together");

    private static double readinessCompatibility(FantasyProfile.ExplorationReadiness a,
                                                 FantasyProfile.ExplorationReadiness b) {
        if (a == b) return 1.0;
        if (a == FantasyProfile.ExplorationReadiness.CURIOUS
                || b == FantasyProfile.ExplorationReadiness.CURIOUS) return 0.7;
        if (a == FantasyProfile.ExplorationReadiness.NOT_LOOKING
                || b == FantasyProfile.ExplorationReadiness.NOT_LOOKING) return 0.0;
        return 0.5;
    }

    private static int completeness(FantasyProfile p) {
        int filled = 0;
        if (notBlank(p.getIntroduction())) filled++;
        if (notBlank(p.getConnectionIntention())) filled++;
        if (!p.getCategorySlugs().isEmpty()) filled++;
        if (!p.getInterests().isEmpty()) filled++;
        if (notBlank(p.getDesiredExperiences())) filled++;
        if (notBlank(p.getBoundaries())) filled++;
        return Math.round(filled * 100f / 6f);
    }

    private static boolean notBlank(String s) { return s != null && !s.isBlank(); }

    private static String lower(String s) { return s == null ? null : s.toLowerCase(Locale.ROOT); }
}
