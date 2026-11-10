package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.exception.ErrorCodes;
import com.roadnet.model.ChatSuggestion;
import com.roadnet.model.ManagedAppointment;
import com.roadnet.model.ManagedProfileLink;
import com.roadnet.model.ManagementActivityLog;
import com.roadnet.model.ManagementPermission;
import com.roadnet.model.User;
import com.roadnet.model.enums.AppointmentStatus;
import com.roadnet.model.enums.ChatSuggestionTrigger;
import com.roadnet.model.enums.ManagementModel;
import com.roadnet.model.enums.ManagementPermissionType;
import com.roadnet.model.enums.ManagementStatus;
import com.roadnet.model.enums.NotificationType;
import com.roadnet.model.enums.OperationalStatus;
import com.roadnet.repository.ChatSuggestionRepository;
import com.roadnet.repository.ManagedAppointmentRepository;
import com.roadnet.repository.ManagedProfileLinkRepository;
import com.roadnet.repository.ManagementActivityLogRepository;
import com.roadnet.repository.ManagementPermissionRepository;
import com.roadnet.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Period;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class RoadManagerService {

    private static final org.slf4j.Logger log =
            org.slf4j.LoggerFactory.getLogger(RoadManagerService.class);

    /** Pending requests older than this many days are auto-expired on read. */
    static final int PENDING_STALE_DAYS = 30;

    private final ManagedProfileLinkRepository linkRepository;
    private final ManagementPermissionRepository permissionRepository;
    private final ManagementActivityLogRepository activityLogRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final ManagedAppointmentRepository appointmentRepository;
    private final ChatEventService chatEventService;
    private final AccessFormulaService accessFormula;
    private final MailService mailService;
    private final ChatSuggestionRepository chatSuggestionRepository;
    private final PasswordEncoder passwordEncoder;
    private final VerificationGate verificationGate;
    private final SecureRandom secureRandom = new SecureRandom();

    /** Uppercase+digits+symbols, no ambiguous characters (I/O/0/1). */
    private static final String TEMP_PASSWORD_CHARS =
            "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789@#$%";

    private static final int TEMP_PASSWORD_LENGTH = 16;

    public RoadManagerService(ManagedProfileLinkRepository linkRepository,
                              ManagementPermissionRepository permissionRepository,
                              ManagementActivityLogRepository activityLogRepository,
                              UserRepository userRepository,
                              NotificationService notificationService,
                              ManagedAppointmentRepository appointmentRepository,
                              ChatEventService chatEventService,
                              AccessFormulaService accessFormula,
                              MailService mailService,
                              ChatSuggestionRepository chatSuggestionRepository,
                              PasswordEncoder passwordEncoder,
                              VerificationGate verificationGate) {
        this.linkRepository = linkRepository;
        this.permissionRepository = permissionRepository;
        this.activityLogRepository = activityLogRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
        this.appointmentRepository = appointmentRepository;
        this.chatEventService = chatEventService;
        this.accessFormula = accessFormula;
        this.mailService = mailService;
        this.chatSuggestionRepository = chatSuggestionRepository;
        this.passwordEncoder = passwordEncoder;
        this.verificationGate = verificationGate;
    }

    /**
     * NEG-3: adults-only gate shared with registration (AuthService). A user with
     * a null or under-18 DOB cannot take part in Road Manager relationships.
     */
    private void requireAdult(User user, String roleLabel) {
        if (user.getDob() == null
                || Period.between(user.getDob(), LocalDate.now()).getYears() < 18) {
            throw new ApiException(
                    "Road Manager requires verified adults. " + roleLabel
                            + " is not eligible (must be 18+).",
                    HttpStatus.FORBIDDEN);
        }
    }

    /**
     * A manager requests permission to manage the profile of {@code owner}.
     *
     * NEG-2: the requester must not be the target themselves.
     * NEG-3: both parties must be adults.
     * Duplicate: only one PENDING/ACTIVE link may exist per (owner, manager).
     */
    @Transactional
    public ManagedProfileLink requestToManage(User requester, Long ownerUserId,
                                              List<ManagementPermissionType> requestedPermissions) {
        if (requester == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        requireAdult(requester, "The requester");
        if (requester.getId().equals(ownerUserId)) {
            throw new ApiException("You cannot grant Road Manager access to yourself",
                    HttpStatus.FORBIDDEN);
        }
        User owner = userRepository.findById(ownerUserId)
                .orElseThrow(() -> new ApiException("Profile owner not found",
                        HttpStatus.NOT_FOUND));
        requireAdult(owner, "The profile owner");

        boolean existing = linkRepository.findFirstByOwnerAndManagerAndStatusIn(
                owner, requester, List.of(ManagementStatus.PENDING, ManagementStatus.ACTIVE))
                .isPresent();
        if (existing) {
            throw new ApiException("A pending or active Road Manager request already exists for this pair",
                    HttpStatus.CONFLICT);
        }

        ManagedProfileLink link = new ManagedProfileLink();
        link.setOwner(owner);
        link.setManager(requester);
        link.setStatus(ManagementStatus.PENDING);
        link.setManagementModel(ManagementModel.INDIVIDUAL_MANAGED);
        link.setRequestedAt(LocalDateTime.now());
        link.setCreatedAt(LocalDateTime.now());
        link.setUpdatedAt(LocalDateTime.now());
        link = linkRepository.save(link);

        grantPermissions(link, requestedPermissions);
        log(link, requester, "REQUEST_CREATED", "status", "none", "PENDING",
                ManagementPermissionType.VIEW);
        notificationService.createNotification(owner.getId(), NotificationType.ROAD_MANAGER_REQUEST,
                "New Road Manager request",
                requester.getDisplayName() + " requested access to manage your profile.",
                link.getId(), "/road-manager");
        // Spells out exactly what is being asked for. The notification only says
        // "requested access", which is not enough for someone deciding whether to
        // hand over standing over their profile.
        createChatSuggestion(owner, link, ChatSuggestionTrigger.ROAD_MANAGER_REQUEST_RECEIVED,
                requester.getDisplayName() + " asked to manage your profile",
                requester.getDisplayName() + " is asking for these permissions: "
                        + describePermissions(requestedPermissions)
                        + ". Nothing is shared until you accept, and you can revoke it at any time.",
                "Review request", "/road-manager",
                Map.of("linkId", link.getId()));
        return link;
    }

    /** Human-readable permission list for the request suggestion body. */
    private String describePermissions(List<ManagementPermissionType> types) {
        if (types == null || types.isEmpty()) {
            return "view only";
        }
        StringBuilder sb = new StringBuilder();
        for (ManagementPermissionType t : types) {
            if (t == ManagementPermissionType.FULL_MANAGEMENT) {
                return "full management (everything)";
            }
            if (sb.length() > 0) {
                sb.append(", ");
            }
            String label = t.name().toLowerCase().replace('_', ' ');
            sb.append(label);
        }
        return sb.toString();
    }

    /**
     * Owner decides on a pending request: allow (ACTIVE) or decline.
     * Only the profile owner may respond.
     */
    @Transactional
    public ManagedProfileLink respond(Long linkId, User actor, boolean allow) {
        if (actor == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        return applyRespond(requireLink(linkId), actor, allow);
    }

    private ManagedProfileLink applyRespond(ManagedProfileLink link, User actor, boolean allow) {
        if (!link.getOwner().getId().equals(actor.getId())) {
            throw new ApiException("Only the profile owner can respond to this request",
                    HttpStatus.FORBIDDEN);
        }
        if (link.getStatus() != ManagementStatus.PENDING) {
            throw new ApiException("This request is no longer pending", HttpStatus.CONFLICT);
        }
        if (allow) {
            link.setStatus(ManagementStatus.ACTIVE);
            link.setAuthorizedAt(LocalDateTime.now());
            link.setUpdatedAt(LocalDateTime.now());
            log(link, actor, "REQUEST_ALLOWED", "status", "PENDING", "ACTIVE",
                    ManagementPermissionType.FULL_MANAGEMENT);
            notificationService.createNotification(link.getManager().getId(),
                    NotificationType.ROAD_MANAGER_ACCEPTED,
                    "Road Manager request approved",
                    link.getOwner().getDisplayName() + " approved your Road Manager access.",
                    link.getId(), "/road-manager");
            // The manager now has standing over this profile, so the suggestion
            // tells them what that means and how to start the conversation. A bare
            // notification says "approved" without saying what was just granted.
            createChatSuggestion(link.getManager(), link,
                    ChatSuggestionTrigger.ROAD_MANAGER_ACCESS_GRANTED,
                    link.getOwner().getDisplayName() + " approved your Road Manager request",
                    "You can now view and manage " + link.getOwner().getDisplayName()
                            + "'s profile with the permissions they granted. "
                            + "They can change or revoke this at any time.",
                    "Open Road Manager", "/road-manager",
                    Map.of("linkId", link.getId()));
        } else {
            link.setStatus(ManagementStatus.DECLINED);
            link.setUpdatedAt(LocalDateTime.now());
            revokePermissions(link);
            log(link, actor, "REQUEST_DECLINED", "status", "PENDING", "DECLINED",
                    ManagementPermissionType.VIEW);
            notificationService.createNotification(link.getManager().getId(),
                    NotificationType.ROAD_MANAGER_DECLINED,
                    "Road Manager request declined",
                    link.getOwner().getDisplayName() + " declined your Road Manager request.",
                    link.getId(), "/road-manager");
            // A decline is the one Road Manager outcome that leaves nothing to do,
            // so it needs to say so plainly. Without this the manager is left with a
            // silent request and no indication that re-asking is possible.
            createChatSuggestion(link.getManager(), link,
                    ChatSuggestionTrigger.ROAD_MANAGER_REQUEST_RECEIVED,
                    link.getOwner().getDisplayName() + " declined your request",
                    "You no longer have access to " + link.getOwner().getDisplayName()
                            + "'s profile. You can send a new request later if they would like help.",
                    "Back to Road Manager", "/road-manager",
                    Map.of("linkId", link.getId()));
        }
        return linkRepository.save(link);
    }

    /**
     * The requesting manager withdraws their own pending request. Only the
     * manager may cancel it, and only while it is still pending.
     */
    @Transactional
    public ManagedProfileLink withdrawRequest(Long linkId, User actor) {
        if (actor == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        ManagedProfileLink link = requireLink(linkId);
        if (!link.getManager().getId().equals(actor.getId())) {
            throw new ApiException("Only the requesting manager can withdraw this request",
                    HttpStatus.FORBIDDEN);
        }
        if (link.getStatus() != ManagementStatus.PENDING) {
            throw new ApiException("This request is no longer pending", HttpStatus.CONFLICT);
        }
        link.setStatus(ManagementStatus.CANCELLED);
        link.setUpdatedAt(LocalDateTime.now());
        revokePermissions(link);
        log(link, actor, "REQUEST_WITHDRAWN", "status", "PENDING", "CANCELLED",
                ManagementPermissionType.VIEW);
        notificationService.createNotification(link.getOwner().getId(),
                NotificationType.ROAD_MANAGER_REQUEST_CANCELLED,
                "Road Manager request withdrawn",
                actor.getDisplayName() + " withdrew their Road Manager request.",
                link.getId(), "/road-manager");
        return linkRepository.save(link);
    }

    /**
     * Owner revokes an active authorization immediately.
     */
    @Transactional
    public ManagedProfileLink revoke(Long linkId, User actor) {
        if (actor == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        return applyRevoke(requireLink(linkId), actor);
    }

    private ManagedProfileLink applyRevoke(ManagedProfileLink link, User actor) {
        if (!link.getOwner().getId().equals(actor.getId())) {
            throw new ApiException("Only the profile owner can revoke this authorization",
                    HttpStatus.FORBIDDEN);
        }
        if (link.getStatus() != ManagementStatus.ACTIVE
                && link.getStatus() != ManagementStatus.PENDING
                && link.getStatus() != ManagementStatus.EXPIRED) {
            throw new ApiException("This authorization is not active", HttpStatus.CONFLICT);
        }
        String previous = link.getStatus().name();
        link.setStatus(ManagementStatus.REVOKED);
        link.setRevokedAt(LocalDateTime.now());
        link.setUpdatedAt(LocalDateTime.now());
        revokePermissions(link);
        log(link, actor, "AUTHORIZATION_REVOKED", "status",
                previous, "REVOKED",
                ManagementPermissionType.FULL_MANAGEMENT);
        notificationService.createNotification(link.getManager().getId(),
                NotificationType.ROAD_MANAGER_REVOKED,
                "Road Manager access revoked",
                link.getOwner().getDisplayName() + " revoked your Road Manager access.",
                link.getId(), "/road-manager");
        return linkRepository.save(link);
    }

    /**
     * Lazily expires pending requests that have been waiting longer than the
     * stale window. Runs at the start of every read path so the status and the
     * audit trail stay truthful without a scheduler. Audited (owner is the
     * actor) but deliberately produces no notification.
     */
    @Transactional
    public void expireStalePending() {
        LocalDateTime cutoff = LocalDateTime.now().minusDays(PENDING_STALE_DAYS);
        List<ManagedProfileLink> stale = linkRepository.findByStatus(ManagementStatus.PENDING);
        for (ManagedProfileLink link : stale) {
            if (link.getRequestedAt() != null && link.getRequestedAt().isBefore(cutoff)) {
                link.setStatus(ManagementStatus.EXPIRED);
                link.setUpdatedAt(LocalDateTime.now());
                revokePermissions(link);
                log(link, link.getOwner(), "REQUEST_EXPIRED", "status",
                        "PENDING", "EXPIRED", ManagementPermissionType.VIEW);
                linkRepository.save(link);
            }
        }
    }

    /**
     * Owner edits the exact permission subset granted to the manager.
     * The manager can never modify permissions on their own authorization (NEG-2).
     * The previous grant set is captured and written to the audit trail.
     */
    @Transactional
    public List<ManagementPermission> updatePermissions(Long linkId, User actor,
                                                        List<ManagementPermissionType> permissions) {
        if (actor == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        ManagedProfileLink link = requireLink(linkId);
        if (!link.getOwner().getId().equals(actor.getId())) {
            throw new ApiException("Only the profile owner can change permissions",
                    HttpStatus.FORBIDDEN);
        }
        if (link.getStatus() != ManagementStatus.ACTIVE
                && link.getStatus() != ManagementStatus.PENDING) {
            throw new ApiException("This authorization is not active", HttpStatus.CONFLICT);
        }
        String previous = joinNames(activePermissions(link));
        revokePermissions(link);
        List<ManagementPermission> saved = grantPermissions(link, permissions);
        log(link, actor, "PERMISSIONS_UPDATED", "permissions",
                previous, joinNames(saved), ManagementPermissionType.VIEW);
        return saved;
    }

    /**
     * Grants the requested permission set to the link's manager. An empty
     * request degrades to the minimum safe grant: VIEW. FULL_MANAGEMENT is
     * recorded as-is (it is the owner's explicit choice).
     */
    private List<ManagementPermission> grantPermissions(
            ManagedProfileLink link, List<ManagementPermissionType> types) {
        List<ManagementPermission> saved = new ArrayList<>();
        List<ManagementPermissionType> list = types == null || types.isEmpty()
                ? List.of(ManagementPermissionType.VIEW) : types;
        for (ManagementPermissionType type : list) {
            ManagementPermission p = new ManagementPermission();
            p.setManagedProfileLink(link);
            p.setPermissionType(type);
            p.setGrantedAt(LocalDateTime.now());
            saved.add(permissionRepository.save(p));
        }
        return saved;
    }

    private void revokePermissions(ManagedProfileLink link) {
        List<ManagementPermission> active = permissionRepository
                .findByManagedProfileLinkAndRevokedAtIsNull(link);
        for (ManagementPermission p : active) {
            p.setRevokedAt(LocalDateTime.now());
            permissionRepository.save(p);
        }
    }

    /**
     * Pending + declined requests where the given user is the profile owner.
     */
    @Transactional
    public List<Map<String, Object>> receivedRequests(Long ownerId) {
        expireStalePending();
        User owner = userRepository.findById(ownerId)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
        return linkRepository.findByOwnerOrderByRequestedAtDesc(owner).stream()
                .map(l -> summarize(l, ownerId))
                .toList();
    }

    /**
     * Authorizations involving the given user (as owner or manager).
     */
    @Transactional
    public List<Map<String, Object>> authorizations(Long userId) {
        expireStalePending();
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
        List<Map<String, Object>> result = new ArrayList<>();
        linkRepository.findByOwnerOrderByRequestedAtDesc(user).forEach(l ->
                result.add(summarize(l, userId)));
        linkRepository.findByManagerOrderByRequestedAtDesc(user).forEach(l ->
                result.add(summarize(l, userId)));
        return result;
    }

    /**
     * The manager's lens on the relationship: every profile they manage
     * (or have a pending request for), each with the owner's identity and
     * the capability set they currently hold.
     */
    @Transactional
    public List<Map<String, Object>> myManagedProfiles(Long managerId) {
        expireStalePending();
        User manager = userRepository.findById(managerId)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
        return linkRepository.findByManagerOrderByRequestedAtDesc(manager).stream()
                .map(l -> summarize(l, managerId))
                .toList();
    }

    /**
     * Every relationship where the given user is the OWNER, regardless of
     * status — feeds the owner's "who manages me" dashboard.
     */
    @Transactional
    public List<Map<String, Object>> ownerManagedProfiles(Long ownerId) {
        expireStalePending();
        User owner = userRepository.findById(ownerId)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
        return linkRepository.findByOwnerOrderByRequestedAtDesc(owner).stream()
                .map(l -> summarize(l, ownerId))
                .toList();
    }

    /**
     * The audit trail for every relation involving {@code userId}. The owner
     * is always entitled to their own history; the manager may only see it
     * while an ACTIVE authorization with VIEW_ACTIVITY (or FULL_MANAGEMENT)
     * is in force for that link.
     */
    @Transactional
    public List<Map<String, Object>> activityForUser(Long userId) {
        expireStalePending();
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
        List<ManagedProfileLink> links = new ArrayList<>();
        links.addAll(linkRepository.findByOwnerOrderByRequestedAtDesc(user));
        linkRepository.findByManagerOrderByRequestedAtDesc(user).stream()
                .filter(l -> hasPermission(l, ManagementPermissionType.VIEW_ACTIVITY))
                .forEach(links::add);
        if (links.isEmpty()) {
            return List.of();
        }
        return activityLogRepository.findByManagedProfileLinkInOrderByTimestampDesc(links).stream()
                .map(this::activityMap)
                .toList();
    }

    /**
     * The audit trail for one specific authorization. The owner may always
     * read it; the manager needs VIEW_ACTIVITY (or FULL_MANAGEMENT) on the
     * link, which is only meaningful while the authorization is ACTIVE.
     */
    @Transactional
    public List<Map<String, Object>> activityForLink(Long linkId, User actor) {
        if (actor == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        expireStalePending();
        ManagedProfileLink link = requireLink(linkId);
        if (!link.getOwner().getId().equals(actor.getId())
                && !link.getManager().getId().equals(actor.getId())) {
            throw new ApiException("You are not a party to this authorization",
                    HttpStatus.FORBIDDEN);
        }
        if (link.getManager().getId().equals(actor.getId())
                && !hasPermission(link, ManagementPermissionType.VIEW_ACTIVITY)) {
            throw new ApiException(
                    "The granted permissions do not include VIEW_ACTIVITY for this profile",
                    HttpStatus.FORBIDDEN);
        }
        return activityLogRepository.findByManagedProfileLinkOrderByTimestampDesc(link).stream()
                .map(this::activityMap)
                .toList();
    }

    /* ---------------------------------------------------------------------
     * Post-approval ACTIONS — the manager actually manages the profile
     * inside the granted permissions. Every action is audited, notifies the
     * other party and pushes a real-time "road-manager" event to BOTH the
     * owner and the manager via the shared chat WebSocket channel.
     * ------------------------------------------------------------------- */

    private ManagedProfileLink requireActiveLink(User manager, Long ownerUserId) {
        User owner = userRepository.findById(ownerUserId)
                .orElseThrow(() -> new ApiException("Profile owner not found",
                        HttpStatus.NOT_FOUND));
        return linkRepository.findFirstByOwnerAndManagerAndStatusIn(
                        owner, manager, List.of(ManagementStatus.ACTIVE))
                .orElseThrow(() -> new ApiException(
                        "No active management authorization covers this profile",
                        HttpStatus.FORBIDDEN));
    }

    private ManagedAppointment requireAppointment(Long appointmentId) {
        return appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new ApiException("Appointment not found",
                        HttpStatus.NOT_FOUND));
    }

    /** Actor must be the owner or the assigned manager of the appointment's link. */
    private ManagedProfileLink requireLinkParty(Long linkId, User actor) {
        ManagedProfileLink link = requireLink(linkId);
        boolean party = link.getOwner().getId().equals(actor.getId())
                || link.getManager().getId().equals(actor.getId());
        if (!party) {
            throw new ApiException("You are not a party to this authorization",
                    HttpStatus.FORBIDDEN);
        }
        return link;
    }

    /**
     * Party membership is not authorization.
     *
     * <p>A revoked manager is still recorded as {@code link.manager}, so any check
     * that only asks "are you a party to this link?" keeps answering yes after the
     * owner has revoked the authorization. That is how a revoked manager kept
     * reading the appointment book: the row said they were the manager, the link
     * said nothing else, and nothing re-checked the status or the granted set.
     *
     * <p>So reads go through here instead:
     * <ul>
     *   <li>the <b>owner</b> always passes — it is their own profile, and a closed
     *       or revoked authorization must not lock them out of their own data;</li>
     *   <li>the <b>manager</b> must have an ACTIVE link and hold VIEW.</li>
     * </ul>
     * Mutations still layer their own capability on top (SCHEDULE_APPOINTMENTS and
     * friends); this is the floor, not the ceiling.
     */
    private ManagedProfileLink requireReadAccess(Long linkId, User actor) {
        ManagedProfileLink link = requireLinkParty(linkId, actor);
        if (link.getOwner().getId().equals(actor.getId())) {
            return link;
        }
        if (link.getStatus() != ManagementStatus.ACTIVE) {
            throw new ApiException(
                    "This management authorization is " + link.getStatus().name().toLowerCase()
                            + " and no longer grants access",
                    HttpStatus.FORBIDDEN, com.roadnet.exception.ErrorCodes.FORBIDDEN,
                    Map.of("status", link.getStatus().name()));
        }
        requirePermission(link, ManagementPermissionType.VIEW);
        return link;
    }

    private ManagedAppointment requireAppointmentParty(Long appointmentId, User actor) {
        ManagedAppointment appointment = requireAppointment(appointmentId);
        requireLinkParty(appointment.getManagedProfileLink().getId(), actor);
        return appointment;
    }

    /**
     * MANAGE_PROFILE: manager edits the permitted, whitened profile fields of
     * the owner. Identity fields (username/email/dob) stay owner-only.
     */
    @Transactional
    public Map<String, Object> updateManagedProfile(User manager, Long ownerUserId,
                                                    Map<String, Object> fields) {
        if (manager == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        ManagedProfileLink link = requireActiveLink(manager, ownerUserId);
        requirePermission(link, ManagementPermissionType.MANAGE_PROFILE);
        User owner = link.getOwner();

        List<String> audit = new ArrayList<>();
        if (fields != null) {
            if (fields.containsKey("bio")) {
                setText(owner.getId(), owner::getBio, value -> owner.setBio(value), fields.get("bio"), 600, "bio", audit);
            }
            if (fields.containsKey("profession")) {
                setText(owner.getId(), owner::getProfession, owner::setProfession, fields.get("profession"), 140, "profession", audit);
            }
            if (fields.containsKey("city")) {
                setText(owner.getId(), owner::getCity, owner::setCity, fields.get("city"), 120, "city", audit);
            }
            if (fields.containsKey("address")) {
                setText(owner.getId(), owner::getAddress, owner::setAddress, fields.get("address"), 255, "address", audit);
            }
            if (fields.containsKey("phoneNumber")) {
                setText(owner.getId(), owner::getPhoneNumber, owner::setPhoneNumber, fields.get("phoneNumber"), 40, "phoneNumber", audit);
            }
            if (fields.containsKey("nationality")) {
                setText(owner.getId(), owner::getNationality, owner::setNationality, fields.get("nationality"), 120, "nationality", audit);
            }
            if (fields.containsKey("maritalStatus")) {
                Object raw = fields.get("maritalStatus");
                try {
                    String value = raw == null ? "" : String.valueOf(raw).trim();
                    com.roadnet.model.enums.MaritalStatus next = value.isEmpty()
                            ? null : com.roadnet.model.enums.MaritalStatus.valueOf(value.toUpperCase());
                    if (owner.getMaritalStatus() != next) {
                        String prev = owner.getMaritalStatus() == null ? "none"
                                : owner.getMaritalStatus().name();
                        owner.setMaritalStatus(next);
                        audit.add("maritalStatus: " + prev + " -> " + (next == null ? "none" : next.name()));
                    }
                } catch (IllegalArgumentException ignored) {
                    // unknown marital status — ignore that single field
                }
            }
        }
        if (audit.isEmpty()) {
            return profilePayload(owner, link, manager.getId());
        }
        userRepository.save(owner);

        log(link, manager, "PROFILE_EDITED", "profile", String.join("; ", audit),
                "profile updated", ManagementPermissionType.MANAGE_PROFILE);
        notificationService.createNotification(owner.getId(),
                NotificationType.ROAD_MANAGER_PROFILE_UPDATED,
                manager.getDisplayName() + " updated your profile",
                audit.size() + " field(s) changed on your Road profile.",
                link.getId(), "/road-manager");
        touch(link);
        pushRoadManagerEvent(link, "profile_updated");
        return profilePayload(owner, link, manager.getId());
    }

    /**
     * STATUS: manager sets the operational state of the managed profile.
     */
    @Transactional
    public Map<String, Object> setOperationalStatus(User manager, Long ownerUserId,
                                                    OperationalStatus status) {
        if (manager == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        if (status == null) {
            throw new ApiException("status is required", HttpStatus.BAD_REQUEST);
        }
        ManagedProfileLink link = requireActiveLink(manager, ownerUserId);
        requirePermission(link, ManagementPermissionType.STATUS);
        return applyStatus(link, manager, status);
    }

    private Map<String, Object> applyStatus(ManagedProfileLink link, User actor,
                                            OperationalStatus status) {
        OperationalStatus previous = link.getOperationalStatus() == null
                ? OperationalStatus.AVAILABLE : link.getOperationalStatus();
        link.setOperationalStatus(status);
        linkRepository.save(link);

        log(link, actor, "STATUS_UPDATED", "status",
                previous.name(), status.name(), ManagementPermissionType.STATUS);
        notificationService.createNotification(link.getOwner().getId(),
                NotificationType.ROAD_MANAGER_STATUS_UPDATED,
                "Status updated on your profile",
                actor.getDisplayName() + " set your operational status to "
                        + status.name().replace('_', ' ') + ".",
                link.getId(), "/road-manager");
        touch(link);
        pushRoadManagerEvent(link, "status_updated");
        return summarize(link, actor.getId());
    }

    /* ---------------------------------------------------------------------
     * BULK OPERATIONS — apply the same action to many links at once. Every
     * item is checked independently; a link that fails the permission or
     * state check is skipped with an explanatory result and the rest are
     * still applied (spec: skip + explain per profile).
     * ------------------------------------------------------------------- */

    /** Owner accepts or declines several incoming requests at once. */
    @Transactional
    public List<Map<String, Object>> bulkRespond(User actor, List<Long> ids, boolean allow) {
        if (actor == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        List<Map<String, Object>> results = new ArrayList<>();
        for (Long id : ids) {
            Map<String, Object> r = new LinkedHashMap<>();
            r.put("id", id);
            try {
                ManagedProfileLink link = requireLink(id);
                applyRespond(link, actor, allow);
                r.put("ok", true);
                r.put("status", link.getStatus().name());
            } catch (ApiException ex) {
                r.put("ok", false);
                r.put("error", ex.getMessage());
            }
            results.add(r);
        }
        return results;
    }

    /** Owner revokes several authorizations at once. */
    @Transactional
    public List<Map<String, Object>> bulkRevoke(User actor, List<Long> ids) {
        if (actor == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        List<Map<String, Object>> results = new ArrayList<>();
        for (Long id : ids) {
            Map<String, Object> r = new LinkedHashMap<>();
            r.put("id", id);
            try {
                ManagedProfileLink link = requireLink(id);
                applyRevoke(link, actor);
                r.put("ok", true);
                r.put("status", ManagementStatus.REVOKED.name());
            } catch (ApiException ex) {
                r.put("ok", false);
                r.put("error", ex.getMessage());
            }
            results.add(r);
        }
        return results;
    }

    /**
     * Manager sets the operational status across several profiles they manage.
     * Any link without an ACTIVE grant that includes STATUS (or
     * FULL_MANAGEMENT) is skipped with the reason in its result entry.
     */
    @Transactional
    public List<Map<String, Object>> bulkStatus(User actor, List<Long> ids,
                                                OperationalStatus status) {
        if (actor == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        if (status == null) {
            throw new ApiException("status is required", HttpStatus.BAD_REQUEST);
        }
        List<Map<String, Object>> results = new ArrayList<>();
        for (Long id : ids) {
            Map<String, Object> r = new LinkedHashMap<>();
            r.put("id", id);
            try {
                ManagedProfileLink link = requireLink(id);
                if (!link.getManager().getId().equals(actor.getId())) {
                    throw new ApiException("You are not the assigned manager",
                            HttpStatus.FORBIDDEN);
                }
                requirePermission(link, ManagementPermissionType.STATUS);
                applyStatus(link, actor, status);
                r.put("ok", true);
                r.put("status", status.name());
            } catch (ApiException ex) {
                r.put("ok", false);
                r.put("error", ex.getMessage());
            }
            results.add(r);
        }
        return results;
    }

    /* ---------------------------------------------------------------------
     * OVERVIEW — the Road Manager landing dashboard. Every number is derived
     * from real relationships, appointments and activity; the attention list
     * is produced by the deterministic rules below (no AI, no fabricated
     * statistics).
     * ------------------------------------------------------------------- */

    @Transactional
    public Map<String, Object> overview(User actor) {
        if (actor == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        expireStalePending();
        List<Map<String, Object>> owned = ownerManagedProfiles(actor.getId());
        List<Map<String, Object>> managed = myManagedProfiles(actor.getId());
        long awaitingDecision = owned.stream()
                .filter(m -> "PENDING".equals(m.get("status"))).count();
        long managedActive = managed.stream()
                .filter(m -> "ACTIVE".equals(m.get("status"))).count();
        long pendingOutgoing = managed.stream()
                .filter(m -> "PENDING".equals(m.get("status"))).count();

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime horizon = now.plusDays(7);
        List<ManagedProfileLink> links = new ArrayList<>();
        links.addAll(linkRepository.findByOwnerOrderByRequestedAtDesc(actor));
        links.addAll(linkRepository.findByManagerOrderByRequestedAtDesc(actor));

        List<Map<String, Object>> upcomingAll = new ArrayList<>();
        long expiringSoon = 0;
        for (ManagedProfileLink l : links) {
            appointmentRepository.findUpcoming(l,
                            List.of(AppointmentStatus.PLANNED, AppointmentStatus.CONFIRMED), now)
                    .stream().filter(a -> a.getScheduledAt().isBefore(horizon))
                    .forEach(a -> upcomingAll.add(appointmentMap(a)));
            if (l.getStatus() == ManagementStatus.ACTIVE && l.getExpiresAt() != null
                    && l.getExpiresAt().isAfter(now) && l.getExpiresAt().isBefore(horizon)) {
                expiringSoon++;
            }
        }
        upcomingAll.sort(Comparator.comparing(m -> (LocalDateTime) m.get("scheduledAt")));
        List<Map<String, Object>> upcoming = upcomingAll.size() > 10
                ? new ArrayList<>(upcomingAll.subList(0, 10)) : upcomingAll;
        long upcoming3d = upcoming.stream()
                .filter(m -> ((LocalDateTime) m.get("scheduledAt")).isBefore(now.plusDays(3)))
                .count();

        List<Map<String, Object>> attention = new ArrayList<>();
        addAttention(attention, "decision", awaitingDecision,
                "requests are waiting for your decision", "respond");
        addAttention(attention, "outgoing", pendingOutgoing,
                "outgoing requests are waiting for the profile owner", "requests");
        addAttention(attention, "expiry", expiringSoon,
                "authorizations expire within 7 days", "managed");
        addAttention(attention, "appointments", upcoming3d,
                "appointments are scheduled within 3 days", "appointments");

        List<Map<String, Object>> quickActions = new ArrayList<>();
        quickActions.add(act("request", "Request to manage", "road-manager", true));
        quickActions.add(act("respond", "Decide on requests", "respond", awaitingDecision > 0));
        quickActions.add(act("revoke", "Revoke access", "managed", managedActive > 0));
        quickActions.add(act("status", "Update status", "managed", managedActive > 0));

        List<Map<String, Object>> recent = activityForUser(actor.getId());
        if (recent.size() > 8) {
            recent = new ArrayList<>(recent.subList(0, 8));
        }

        Map<String, Object> kpi = new LinkedHashMap<>();
        kpi.put("managedActive", managedActive);
        kpi.put("pendingOutgoing", pendingOutgoing);
        kpi.put("awaitingDecision", awaitingDecision);
        kpi.put("totalManaged", managed.size());
        kpi.put("upcomingAppointments", Long.valueOf(upcoming.size()));
        kpi.put("expiringSoon", expiringSoon);

        Map<String, Object> overview = new LinkedHashMap<>();
        overview.put("kpi", kpi);
        overview.put("attention", attention);
        overview.put("quickActions", quickActions);
        overview.put("upcomingAppointments", upcoming);
        overview.put("recentActivity", recent);
        return overview;
    }

    private void addAttention(List<Map<String, Object>> out, String key, long count,
                              String message, String action) {
        if (count <= 0) {
            return;
        }
        Map<String, Object> a = new LinkedHashMap<>();
        a.put("key", key);
        a.put("count", count);
        a.put("message", count + " " + message + ".");
        a.put("action", action);
        a.put("severity", "warning");
        out.add(a);
    }

    private Map<String, Object> act(String action, String label, String target, boolean enabled) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("action", action);
        m.put("label", label);
        m.put("target", target);
        m.put("enabled", enabled);
        return m;
    }

    /**
     * Both the owner and an active, VIEW-holding manager can read the
     * appointment book. The status and permission re-check matters here: this is
     * the one management read that used to rely on party membership alone, so a
     * revoked manager kept receiving appointments after the owner cut access.
     */
    @Transactional(readOnly = true)
    public List<Map<String, Object>> listAppointments(User actor, Long linkId) {
        if (actor == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        ManagedProfileLink link = requireReadAccess(linkId, actor);
        return appointmentRepository.findByManagedProfileLinkOrderByScheduledAtDesc(link).stream()
                .map(this::appointmentMap)
                .toList();
    }

    /**
     * SCHEDULE_APPOINTMENTS: manager books an appointment on the owner's
     * profile. The owner is notified in real time.
     */
    @Transactional
    public Map<String, Object> createAppointment(User manager, Long ownerUserId,
                                                 Map<String, Object> payload) {
        if (manager == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        ManagedProfileLink link = requireActiveLink(manager, ownerUserId);
        requirePermission(link, ManagementPermissionType.SCHEDULE_APPOINTMENTS);

        String title = text(payload, "title", 160, true);
        String location = text(payload, "location", 255, false);
        String note = text(payload, "note", 1000, false);
        LocalDateTime scheduledAt = dateTime(payload, "scheduledAt", true);
        int duration = intBetween(payload, "durationMinutes", 5, 1440, 60);

        ManagedAppointment appointment = new ManagedAppointment();
        appointment.setManagedProfileLink(link);
        appointment.setTitle(title);
        appointment.setLocation(location);
        appointment.setNote(note);
        appointment.setScheduledAt(scheduledAt);
        appointment.setDurationMinutes(duration);
        appointment.setCreatedBy(manager);
        appointmentRepository.save(appointment);

        log(link, manager, "APPOINTMENT_CREATED", "appointment",
                "none", title, ManagementPermissionType.SCHEDULE_APPOINTMENTS);
        notificationService.createNotification(link.getOwner().getId(),
                NotificationType.ROAD_MANAGER_APPOINTMENT_CREATED,
                "New appointment scheduled",
                manager.getDisplayName() + " scheduled: " + title + " ("
                        + scheduledAt.toString().replace('T', ' ') + ").",
                link.getId(), "/road-manager");
        touch(link);
        pushRoadManagerEvent(link, "appointment_created");
        return appointmentMap(appointment);
    }

    private static final List<AppointmentStatus> RESCHEDULABLE =
            List.of(AppointmentStatus.PLANNED, AppointmentStatus.CONFIRMED);

    /** Manager (SCHEDULE_APPOINTMENTS) or owner may reschedule a future appointment. */
    @Transactional
    public Map<String, Object> rescheduleAppointment(User actor, Long appointmentId,
                                                     LocalDateTime newScheduledAt,
                                                     Integer durationMinutes) {
        if (actor == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        ManagedAppointment appointment = requireAppointmentParty(appointmentId, actor);
        ManagedProfileLink link = appointment.getManagedProfileLink();
        boolean isOwner = link.getOwner().getId().equals(actor.getId());
        if (!isOwner) {
            requirePermission(link, ManagementPermissionType.SCHEDULE_APPOINTMENTS);
        }
        if (newScheduledAt == null) {
            throw new ApiException("scheduledAt is required", HttpStatus.BAD_REQUEST);
        }
        if (appointment.getStatus() == AppointmentStatus.CANCELLED
                || appointment.getStatus() == AppointmentStatus.COMPLETED) {
            throw new ApiException("A cancelled or completed appointment cannot be rescheduled",
                    HttpStatus.CONFLICT);
        }
        String previous = appointment.getScheduledAt().toString().replace('T', ' ')
                + " (" + appointment.getDurationMinutes() + " min)";
        appointment.setScheduledAt(newScheduledAt);
        if (durationMinutes != null) {
            if (durationMinutes < 5 || durationMinutes > 1440) {
                throw new ApiException("durationMinutes must be between 5 and 1440",
                        HttpStatus.BAD_REQUEST);
            }
            appointment.setDurationMinutes(durationMinutes);
        }
        appointmentRepository.save(appointment);

        User other = isOwner ? link.getManager() : link.getOwner();
        log(link, actor, "APPOINTMENT_RESCHEDULED", "appointment",
                previous, newScheduledAt.toString().replace('T', ' ')
                        + " (" + appointment.getDurationMinutes() + " min)",
                isOwner ? ManagementPermissionType.FULL_MANAGEMENT
                        : ManagementPermissionType.SCHEDULE_APPOINTMENTS);
        notificationService.createNotification(other.getId(),
                NotificationType.ROAD_MANAGER_APPOINTMENT_UPDATED,
                "Appointment rescheduled",
                actor.getDisplayName() + " moved \"" + appointment.getTitle()
                        + "\" to " + newScheduledAt.toString().replace('T', ' ') + ".",
                link.getId(), "/road-manager");
        touch(link);
        pushRoadManagerEvent(link, "appointment_updated");
        return appointmentMap(appointment);
    }

    /** Manager (SCHEDULE_APPOINTMENTS) or owner may cancel a future appointment. */
    @Transactional
    public Map<String, Object> cancelAppointment(User actor, Long appointmentId, String reason) {
        if (actor == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        ManagedAppointment appointment = requireAppointmentParty(appointmentId, actor);
        ManagedProfileLink link = appointment.getManagedProfileLink();
        boolean isOwner = link.getOwner().getId().equals(actor.getId());
        if (!isOwner) {
            requirePermission(link, ManagementPermissionType.SCHEDULE_APPOINTMENTS);
        }
        if (appointment.getStatus() == AppointmentStatus.CANCELLED) {
            throw new ApiException("This appointment is already cancelled", HttpStatus.CONFLICT);
        }
        appointment.setStatus(AppointmentStatus.CANCELLED);
        appointmentRepository.save(appointment);

        User other = isOwner ? link.getManager() : link.getOwner();
        log(link, actor, "APPOINTMENT_CANCELLED", "appointment",
                appointment.getTitle(),
                reason == null || reason.isBlank() ? "cancelled" : reason,
                isOwner ? ManagementPermissionType.FULL_MANAGEMENT
                        : ManagementPermissionType.SCHEDULE_APPOINTMENTS);
        notificationService.createNotification(other.getId(),
                NotificationType.ROAD_MANAGER_APPOINTMENT_CANCELLED,
                "Appointment cancelled",
                actor.getDisplayName() + " cancelled \"" + appointment.getTitle() + "\".",
                link.getId(), "/road-manager");
        touch(link);
        pushRoadManagerEvent(link, "appointment_cancelled");
        return appointmentMap(appointment);
    }

    /** Owner or manager confirms a planned appointment. */
    @Transactional
    public Map<String, Object> confirmAppointment(User actor, Long appointmentId) {
        if (actor == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        ManagedAppointment appointment = requireAppointmentParty(appointmentId, actor);
        ManagedProfileLink link = appointment.getManagedProfileLink();
        boolean isOwner = link.getOwner().getId().equals(actor.getId());
        if (!isOwner) {
            requirePermission(link, ManagementPermissionType.SCHEDULE_APPOINTMENTS);
        }
        if (appointment.getStatus() == AppointmentStatus.CANCELLED
                || appointment.getStatus() == AppointmentStatus.COMPLETED) {
            throw new ApiException("Cannot confirm a cancelled or completed appointment",
                    HttpStatus.CONFLICT);
        }
        String previous = appointment.getStatus().name();
        appointment.setStatus(AppointmentStatus.CONFIRMED);
        appointmentRepository.save(appointment);

        User other = isOwner ? link.getManager() : link.getOwner();
        log(link, actor, "APPOINTMENT_CONFIRMED", "appointment",
                previous, "CONFIRMED",
                isOwner ? ManagementPermissionType.FULL_MANAGEMENT
                        : ManagementPermissionType.SCHEDULE_APPOINTMENTS);
        notificationService.createNotification(other.getId(),
                NotificationType.ROAD_MANAGER_APPOINTMENT_CONFIRMED,
                "Appointment confirmed",
                actor.getDisplayName() + " confirmed \"" + appointment.getTitle() + "\".",
                link.getId(), "/road-manager");
        touch(link);
        pushRoadManagerEvent(link, "appointment_confirmed");
        return appointmentMap(appointment);
    }

    /**
     * COMMUNICATE: manager posts an approved-style announcement to the owner.
     * The owner is notified immediately; the drop is recorded in the audit log.
     */
    @Transactional
    public Map<String, Object> announce(User manager, Long ownerUserId, String message) {
        if (manager == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        ManagedProfileLink link = requireActiveLink(manager, ownerUserId);
        requirePermission(link, ManagementPermissionType.COMMUNICATE);
        if (message == null || message.isBlank()) {
            throw new ApiException("message is required", HttpStatus.BAD_REQUEST);
        }
        if (message.length() > 500) {
            throw new ApiException("message must be at most 500 characters",
                    HttpStatus.BAD_REQUEST);
        }
        String trimmed = message.trim();

        log(link, manager, "COMMUNICATION_POSTED", "communication",
                "none", trimmed, ManagementPermissionType.COMMUNICATE);
        notificationService.createNotification(link.getOwner().getId(),
                NotificationType.ROAD_MANAGER_ANNOUNCEMENT,
                "Message from " + manager.getDisplayName(),
                trimmed, link.getId(), "/road-manager");
        touch(link);
        pushRoadManagerEvent(link, "announcement_posted");

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("posted", true);
        result.put("message", trimmed);
        result.put("at", LocalDateTime.now());
        return result;
    }

    private void setText(Long ownerId, java.util.function.Supplier<String> getter,
                         java.util.function.Consumer<String> setter, Object raw,
                         int maxLength, String field, List<String> audit) {
        String value = raw == null ? "" : String.valueOf(raw).trim();
        if (value.length() > maxLength) {
            throw new ApiException(field + " must be at most " + maxLength + " characters",
                    HttpStatus.BAD_REQUEST);
        }
        String current = getter.get();
        if (!java.util.Objects.equals(norm(current), norm(value))) {
            setter.accept(value.isEmpty() ? null : value);
            audit.add(field + ": " + norm(current) + " -> " + (value.isEmpty() ? "none" : value));
        }
    }

    private String norm(String value) {
        return value == null || value.isBlank() ? "none" : value;
    }

    private String text(Map<String, Object> payload, String key, int maxLength, boolean required) {
        Object raw = payload == null ? null : payload.get(key);
        String value = raw == null ? "" : String.valueOf(raw).trim();
        if (required && value.isEmpty()) {
            throw new ApiException(key + " is required", HttpStatus.BAD_REQUEST);
        }
        if (value.length() > maxLength) {
            throw new ApiException(key + " must be at most " + maxLength + " characters",
                    HttpStatus.BAD_REQUEST);
        }
        return value.isEmpty() ? null : value;
    }

    private LocalDateTime dateTime(Map<String, Object> payload, String key, boolean required) {
        Object raw = payload == null ? null : payload.get(key);
        if (raw == null || String.valueOf(raw).isBlank()) {
            if (required) {
                throw new ApiException(key + " is required", HttpStatus.BAD_REQUEST);
            }
            return null;
        }
        return LocalDateTime.parse(String.valueOf(raw).trim());
    }

    private int intBetween(Map<String, Object> payload, String key, int min, int max, int fallback) {
        Object raw = payload == null ? null : payload.get(key);
        if (raw == null || String.valueOf(raw).isBlank()) {
            return fallback;
        }
        try {
            int value = Integer.parseInt(String.valueOf(raw).trim());
            if (value < min || value > max) {
                throw new ApiException(key + " must be between " + min + " and " + max,
                        HttpStatus.BAD_REQUEST);
            }
            return value;
        } catch (NumberFormatException ex) {
            throw new ApiException(key + " must be a number", HttpStatus.BAD_REQUEST);
        }
    }

    private void touch(ManagedProfileLink link) {
        link.setLastManagedActionAt(LocalDateTime.now());
        linkRepository.save(link);
    }

    /** Real-time: push a "road-manager" event to owner and manager over the chat WS. */
    private void pushRoadManagerEvent(ManagedProfileLink link, String action) {
        Map<String, Object> event = new LinkedHashMap<>();
        event.put("type", "road-manager");
        event.put("action", action);
        event.put("linkId", link.getId());
        event.put("ownerId", link.getOwner().getId());
        event.put("managerId", link.getManager().getId());
        event.put("at", LocalDateTime.now());
        chatEventService.sendWs(link.getOwner().getId(), event);
        chatEventService.sendWs(link.getManager().getId(), event);
    }

    private Map<String, Object> appointmentMap(ManagedAppointment a) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", a.getId());
        map.put("linkId", a.getManagedProfileLink().getId());
        map.put("title", a.getTitle());
        map.put("location", a.getLocation());
        map.put("note", a.getNote());
        map.put("scheduledAt", a.getScheduledAt());
        map.put("durationMinutes", a.getDurationMinutes());
        map.put("status", a.getStatus().name());
        map.put("createdAt", a.getCreatedAt());
        map.put("updatedAt", a.getUpdatedAt());
        if (a.getCreatedBy() == null) {
            map.put("createdBy", null);
        } else {
            Map<String, Object> who = new LinkedHashMap<>();
            who.put("id", a.getCreatedBy().getId());
            who.put("name", a.getCreatedBy().getDisplayName());
            map.put("createdBy", who);
        }
        return map;
    }

    /**
     * Finds adult, non-self users the requester could ask to manage. Used by
     * the manager UI to begin a consent request. Only adults with a DOB pass
     * (the DB trigger enforces the same rule at insert time).
     */
    public List<Map<String, Object>> searchOwners(User requester, String query) {
        if (requester == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        if (query == null || query.isBlank()) {
            return List.of();
        }
        String q = query.trim();
        List<User> results = new ArrayList<>();
        userRepository.findByEmail(q).ifPresent(results::add);
        userRepository.findByUsername(q).ifPresent(results::add);
        results.addAll(userRepository.findTop6ByUsernameContainingIgnoreCase(q));
        results.addAll(userRepository.findTop6ByDisplayNameContainingIgnoreCase(q));
        Map<Long, User> seen = new LinkedHashMap<>();
        for (User u : results) {
            if (u.getId().equals(requester.getId())) {
                continue;
            }
            if (u.getDob() == null
                    || Period.between(u.getDob(), LocalDate.now()).getYears() < 18) {
                continue;
            }
            seen.putIfAbsent(u.getId(), u);
            if (seen.size() >= 10) {
                break;
            }
        }
        return seen.values().stream().map(u -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", u.getId());
            m.put("displayName", u.getDisplayName());
            m.put("username", u.getUsername());
            m.put("profileImage", u.shouldHidePhotos() ? null : u.getProfileImage());
            m.put("city", u.getCity());
            m.put("country", u.getCountry() == null ? null : u.getCountry().getName());
            return m;
        }).toList();
    }

    /**
     * The VIEW-gated read of an owner's profile by an authorized manager.
     * The manager needs an ACTIVE authorization and at least VIEW permission.
     * The owner may always read their own profile.
     */
    @Transactional
    public Map<String, Object> viewProfile(User manager, Long ownerUserId) {
        if (manager == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        User owner = userRepository.findById(ownerUserId)
                .orElseThrow(() -> new ApiException("Profile owner not found",
                        HttpStatus.NOT_FOUND));
        if (owner.getId().equals(manager.getId())) {
            return profilePayload(owner, null, manager.getId());
        }
        ManagedProfileLink link = linkRepository
                .findFirstByOwnerAndManagerAndStatusIn(
                        owner, manager, List.of(ManagementStatus.ACTIVE))
                .orElseThrow(() -> new ApiException(
                        "No active management authorization covers this profile",
                        HttpStatus.FORBIDDEN));
        requirePermission(link, ManagementPermissionType.VIEW);

        log(link, manager, "PROFILE_VIEWED", "profile",
                null, owner.getDisplayName(), ManagementPermissionType.VIEW);

        return profilePayload(owner, link, manager.getId());
    }

    private Map<String, Object> profilePayload(User owner, ManagedProfileLink link, Long viewerId) {
        Map<String, Object> profile = new LinkedHashMap<>();
        profile.put("id", owner.getId());
        profile.put("displayName", owner.getDisplayName());
        profile.put("username", owner.getUsername());
        profile.put("profileImage", owner.shouldHidePhotos() ? null : owner.getProfileImage());
        profile.put("bio", owner.getBio());
        profile.put("country", owner.getCountry() == null ? null : owner.getCountry().getName());
        profile.put("city", owner.getCity());
        profile.put("address", owner.getAddress());
        profile.put("profession", owner.getProfession());
        profile.put("phoneNumber", owner.getPhoneNumber());
        profile.put("nationality", owner.getNationality());
        profile.put("maritalStatus", owner.getMaritalStatus() == null
                ? null : owner.getMaritalStatus().name());
        profile.put("verified", owner.isVerified());
        profile.put("relationship", link == null ? null : summarize(link, viewerId));
        return profile;
    }

    /**
     * The capability check shared by every management action. An active
     * authorization plus (at least) the requested permission is required.
     * FULL_MANAGEMENT implies every other capability.
     *
     * <p>Any granted capability implies VIEW. The owner ticking "schedule
     * appointments" without also ticking "view" has never meant "you may book me
     * an appointment but not see my calendar", and treating the two as
     * independent produced the confusing result that a manager could write to a
     * profile they were not allowed to read. Implemented here so the rule lives
     * in one place rather than being re-derived at each call site.
     */
    public boolean hasPermission(ManagedProfileLink link, ManagementPermissionType type) {
        if (link.getStatus() != ManagementStatus.ACTIVE) {
            return false;
        }
        if (link.getExpiresAt() != null && link.getExpiresAt().isBefore(LocalDateTime.now())) {
            return false;
        }
        List<ManagementPermissionType> active = activePermissions(link);
        if (active.isEmpty()) {
            return false;
        }
        // FULL_MANAGEMENT is an explicit grant of every capability (owner's choice).
        if (active.contains(ManagementPermissionType.FULL_MANAGEMENT)) {
            return true;
        }
        if (type == ManagementPermissionType.VIEW) {
            return true;
        }
        return active.contains(type);
    }

    private void requirePermission(ManagedProfileLink link, ManagementPermissionType type) {
        if (!hasPermission(link, type)) {
            throw new ApiException(
                    "The granted permissions do not include " + type.name() + " for this profile",
                    HttpStatus.FORBIDDEN);
        }
    }

    private List<ManagementPermissionType> activePermissions(ManagedProfileLink link) {
        return permissionRepository.findByManagedProfileLinkAndRevokedAtIsNull(link).stream()
                .map(ManagementPermission::getPermissionType)
                .toList();
    }

    private String joinNames(List<?> values) {
        return values.stream()
                .map(v -> {
                    if (v instanceof ManagementPermissionType t) {
                        return t.name();
                    }
                    if (v instanceof ManagementPermission p) {
                        return p.getPermissionType().name();
                    }
                    return String.valueOf(v);
                })
                .reduce((a, b) -> a + "," + b)
                .orElse("");
    }

    private ManagedProfileLink requireLink(Long linkId) {
        return linkRepository.findById(linkId)
                .orElseThrow(() -> new ApiException("Road Manager authorization not found",
                        HttpStatus.NOT_FOUND));
    }

    private void log(ManagedProfileLink link, User actor, String action, String field,
                     String previous, String current, ManagementPermissionType permission) {
        ManagementActivityLog entry = new ManagementActivityLog();
        entry.setManagedProfileLink(link);
        entry.setActor(actor);
        entry.setAction(action);
        entry.setTargetProfileId(link.getOwner().getId());
        entry.setPreviousValue(previous);
        entry.setNewValue(current);
        entry.setPermissionUsed(permission);
        entry.setTimestamp(LocalDateTime.now());
        activityLogRepository.save(entry);
    }

    public Map<String, Object> summarize(ManagedProfileLink link, Long viewerId) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", link.getId());
        map.put("ownerId", link.getOwner().getId());
        map.put("ownerName", link.getOwner().getDisplayName());
        map.put("ownerUsername", link.getOwner().getUsername());
        map.put("ownerImage", link.getOwner().shouldHidePhotos() ? null : link.getOwner().getProfileImage());
        map.put("managerId", link.getManager().getId());
        map.put("managerName", link.getManager().getDisplayName());
        map.put("managerUsername", link.getManager().getUsername());
        map.put("managerImage", link.getManager().shouldHidePhotos() ? null : link.getManager().getProfileImage());
        map.put("status", link.getStatus().name());
        map.put("managementModel", link.getManagementModel() == null
                ? ManagementModel.INDIVIDUAL_MANAGED.name() : link.getManagementModel().name());
        map.put("requestedAt", link.getRequestedAt());
        map.put("authorizedAt", link.getAuthorizedAt());
        map.put("revokedAt", link.getRevokedAt());
        map.put("expiresAt", link.getExpiresAt());
        map.put("operationalStatus", link.getOperationalStatus() == null
                ? OperationalStatus.AVAILABLE.name() : link.getOperationalStatus().name());
        map.put("lastManagedActionAt", link.getLastManagedActionAt());
        map.put("myRole", link.getOwner().getId().equals(viewerId) ? "owner" : "manager");
        map.put("permissions", activePermissions(link).stream().map(Enum::name).toList());
        List<ManagedAppointment> upcoming = appointmentRepository.findUpcoming(link,
                List.of(AppointmentStatus.PLANNED, AppointmentStatus.CONFIRMED), LocalDateTime.now());
        map.put("nextAppointment", upcoming.isEmpty() ? null : appointmentMap(upcoming.get(0)));
        map.put("appointmentsCount", appointmentRepository.countByManagedProfileLink(link));
        return map;
    }

    private Map<String, Object> activityMap(ManagementActivityLog entry) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", entry.getId());
        map.put("linkId", entry.getManagedProfileLink() == null
                ? null : entry.getManagedProfileLink().getId());
        map.put("actorId", entry.getActor() == null ? null : entry.getActor().getId());
        map.put("actorName", entry.getActor() == null ? null : entry.getActor().getDisplayName());
        map.put("action", entry.getAction());
        map.put("targetProfileId", entry.getTargetProfileId());
        map.put("previousValue", entry.getPreviousValue());
        map.put("newValue", entry.getNewValue());
        map.put("permissionUsed", entry.getPermissionUsed() == null
                ? null : entry.getPermissionUsed().name());
        map.put("timestamp", entry.getTimestamp());
        return map;
    }

    /**
     * Check if the current user is eligible to use Road Manager features.
     * Requires an active PLATINUM subscription.
     */
    @Transactional(readOnly = true)
    public Map<String, Object> checkEligibility(User user) {
        boolean eligible = accessFormula.isRoadManagerEligible(user);
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("eligible", eligible);
        result.put("subscriptionTier", user.getSubscriptionTier() != null ? user.getSubscriptionTier().name() : "FREE");
        result.put("reason", eligible ? "Eligible" : "Road Manager requires an active Platinum subscription");
        // The page uses these to render the locked state and the upgrade button
        // without having to hardcode the plan name.
        result.put("required", "platinum");
        result.put("code", eligible ? null : ErrorCodes.PLAN_REQUIRED);
        return result;
    }

    /**
     * Add a new person to manage: creates account if needed, sends credentials,
     * and creates an ACTIVE management link with createdByManager=true.
     */
    @Transactional
    public Map<String, Object> addPersonToManage(User manager, Map<String, Object> data) {
        // Platinum gate. The controller already refuses non-Platinum callers, but the
        // service is reachable from other entry points, so the rule is repeated here
        // rather than assumed.
        if (!accessFormula.isRoadManagerEligible(manager)) {
            throw new ApiException("Road Manager requires an active Platinum subscription",
                    HttpStatus.FORBIDDEN, ErrorCodes.PLAN_REQUIRED,
                    java.util.Map.of("required", "platinum"));
        }
        // Adding a manager for somebody is one of the three actions an unverified
        // account may not take: it grants standing over another person's profile.
        verificationGate.requireEmailVerified(manager, "add someone to your Road Manager");

        // The managed_profile_links table refuses a manager with no date of birth
        // (or one who is not an adult). Letting that surface as a raw constraint
        // violation returned "An unexpected error occurred" with a 500 and no
        // field to fix, because the Add person form never asks the manager for a
        // DOB. Check it here so the member gets told what to do instead.
        if (manager.getDob() == null) {
            throw new ApiException(
                    "Add your date of birth in your profile before adding someone to your Road Manager",
                    HttpStatus.CONFLICT, ErrorCodes.PROFILE_INCOMPLETE,
                    java.util.Map.of("field", "dob", "reason", "dob_required"));
        }

        String email = trimmed(data, "email", 254);
        if (email == null) {
            throw new ApiException("Email is required", HttpStatus.BAD_REQUEST);
        }
        email = email.toLowerCase();
        if (!email.matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$")) {
            throw new ApiException("Enter a valid email address", HttpStatus.BAD_REQUEST);
        }

        String displayName = trimmed(data, "displayName", 80);
        String username = trimmed(data, "username", 30);
        String dobStr = trimmed(data, "dob", 10);
        String genderStr = trimmed(data, "gender", 20);
        String city = trimmed(data, "city", 80);
        String phoneNumber = trimmed(data, "phoneNumber", 30);
        String profession = trimmed(data, "profession", 80);
        String bio = trimmed(data, "bio", 500);
        String maritalStatusStr = trimmed(data, "maritalStatus", 20);
        String nationality = trimmed(data, "nationality", 60);

        // Managers may not manage themselves.
        if (userRepository.findByEmail(email)
                .map(u -> u.getId().equals(manager.getId()))
                .orElse(false)) {
            throw new ApiException("You cannot add yourself as a managed person",
                    HttpStatus.BAD_REQUEST);
        }

        // An account that already exists is never silently adopted. The member is told
        // the email is taken and offered "send a management request" instead, which is
        // the action that requires the other person's consent — quietly creating a link
        // to a stranger's account would hand out standing over someone's profile
        // without them ever agreeing.
        User existing = userRepository.findByEmail(email).orElse(null);
        if (existing != null) {
            java.util.Optional<ManagedProfileLink> alreadyLinked = linkRepository
                    .findFirstByOwnerAndManagerAndStatusIn(
                            existing, manager,
                            List.of(ManagementStatus.PENDING, ManagementStatus.ACTIVE));
            if (alreadyLinked.isPresent()) {
                // Already related: returning the link is idempotent, not an error.
                return describeAddResult(alreadyLinked.get(), manager.getId(), false, null);
            }
            throw new ApiException("An account already exists with that email. Send a management "
                            + "request instead and they can accept it.",
                    HttpStatus.CONFLICT, ErrorCodes.EMAIL_EXISTS,
                    java.util.Map.of("email", email,
                            "existingUserId", existing.getId(),
                            "canSendRequest", true,
                            "requestEndpoint", "/api/road-manager/requests"));
        }

        User owner;
        String tempPassword = null;

        {
            // Create new user account
            if (username == null || username.isBlank()) {
                username = User.usernameFromEmail(email);
            }
            if (userRepository.existsByUsername(username)) {
                throw new ApiException("Username already taken", HttpStatus.CONFLICT);
            }
            if (userRepository.existsByEmail(email)) {
                throw new ApiException("Email already registered", HttpStatus.CONFLICT);
            }

            owner = new User();
            owner.setEmail(email);
            owner.setUsername(username);
            owner.setDisplayName(displayName != null && !displayName.isBlank() ? displayName : username);

            // Generate random password
            tempPassword = generateTempPassword();
            owner.setPasswordHash(passwordEncoder.encode(tempPassword));

            // Set profile fields if provided
            if (dobStr != null) {
                LocalDate dob;
                try {
                    dob = LocalDate.parse(dobStr);
                } catch (Exception e) {
                    throw new ApiException("Date of birth must be a valid date (YYYY-MM-DD)",
                            HttpStatus.BAD_REQUEST);
                }
                if (dob.isAfter(LocalDate.now())) {
                    throw new ApiException("Date of birth cannot be in the future",
                            HttpStatus.BAD_REQUEST);
                }
                if (Period.between(dob, LocalDate.now()).getYears() < 18) {
                    throw new ApiException("Road Manager profiles must be 18 or older",
                            HttpStatus.BAD_REQUEST);
                }
                owner.setDob(dob);
            }
            if (genderStr != null) {
                owner.setGender(parseEnum(com.roadnet.model.enums.Gender.class, genderStr, "gender"));
            }
            if (city != null) {
                owner.setCity(city);
            }
            if (phoneNumber != null) {
                owner.setPhoneNumber(phoneNumber);
            }
            if (profession != null) {
                owner.setProfession(profession);
            }
            if (bio != null) {
                owner.setBio(bio);
            }
            if (maritalStatusStr != null) {
                owner.setMaritalStatus(parseEnum(
                        com.roadnet.model.enums.MaritalStatus.class, maritalStatusStr, "maritalStatus"));
            }
            if (nationality != null) {
                owner.setNationality(nationality);
            }

            // A manager cannot vouch for identity. The account starts unverified
            // and follows the normal email-verification flow.
            owner.setVerified(false);
            owner.setProfileCompleted(true);
            // The temporary password below is emailed in plaintext, so it is a
            // bearer secret that must not survive first use. Until the holder sets
            // their own, the account is flagged and the client will not let them
            // past the change-password step.
            owner.setMustChangePassword(true);

            userRepository.save(owner);

            // Send credentials email
            if (tempPassword != null) {
                sendManagedAccountCredentials(owner, tempPassword, manager.getDisplayName());
            }
        }

        // Check if link already exists
        boolean existingLink = linkRepository.findFirstByOwnerAndManagerAndStatusIn(
                owner, manager, List.of(ManagementStatus.PENDING, ManagementStatus.ACTIVE))
                .isPresent();
        if (existingLink) {
            throw new ApiException("A pending or active Road Manager request already exists for this pair",
                    HttpStatus.CONFLICT);
        }

        // Create ACTIVE link with createdByManager=true
        ManagedProfileLink link = new ManagedProfileLink();
        link.setOwner(owner);
        link.setManager(manager);
        link.setStatus(ManagementStatus.ACTIVE);
        link.setManagementModel(ManagementModel.INDIVIDUAL_MANAGED);
        link.setRequestedAt(LocalDateTime.now());
        link.setAuthorizedAt(LocalDateTime.now());
        link.setCreatedAt(LocalDateTime.now());
        link.setUpdatedAt(LocalDateTime.now());
        link.setCreatedByManager(true);
        link.setOperationalStatus(OperationalStatus.AVAILABLE);
        link = linkRepository.save(link);

        // Grant default permissions
        List<ManagementPermissionType> permissions = List.of(
                ManagementPermissionType.VIEW,
                ManagementPermissionType.MANAGE_PROFILE,
                ManagementPermissionType.STATUS,
                ManagementPermissionType.SCHEDULE_APPOINTMENTS,
                ManagementPermissionType.COMMUNICATE,
                ManagementPermissionType.VIEW_ACTIVITY
        );
        grantPermissions(link, permissions);

        // Log activity
        log(link, manager, "PERSON_ADDED_BY_MANAGER", "link", "none", "ACTIVE",
                ManagementPermissionType.FULL_MANAGEMENT);

        // Notify owner
        notificationService.createNotification(owner.getId(),
                NotificationType.ROAD_MANAGER_ACCEPTED,
                "Road Manager access granted",
                manager.getDisplayName() + " now manages your profile.",
                link.getId(), "/road-manager");

        // Create chat suggestion for owner explaining why they were added
        createChatSuggestion(owner, link, ChatSuggestionTrigger.ROAD_MANAGER_ACCESS_GRANTED,
                manager.getDisplayName() + " added you to Road Manager",
                manager.getDisplayName() + " (Platinum member) has added you to their managed profiles. " +
                        "They can help manage your profile, schedule appointments, and more. " +
                        "You can revoke this access at any time from your Road Manager dashboard.",
                "View Road Manager", "/road-manager",
                Map.of("linkId", link.getId()));

        // Push realtime event
        pushRoadManagerEvent(link, "person_added");

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("owner", summarize(link, manager.getId()));
        result.put("existingAccount", false);
        // Deliberately never returns the generated password: it is only ever
        // delivered by email, so a leaked API response cannot hand out access.
        result.put("credentialsSent", tempPassword != null);
        return result;
    }

    /** Response shape for a link that already existed (idempotent re-add). */
    private Map<String, Object> describeAddResult(ManagedProfileLink link, Long managerId,
                                                  boolean credentialsSent, String note) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("owner", summarize(link, managerId));
        result.put("existingAccount", true);
        result.put("alreadyLinked", true);
        result.put("credentialsSent", credentialsSent);
        if (note != null) {
            result.put("note", note);
        }
        return result;
    }

    /**
     * Revoke authorization with a reason (from owner).
     */
    @Transactional
    public ManagedProfileLink revokeWithReason(Long linkId, User actor, String reason) {
        if (actor == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        ManagedProfileLink link = requireLink(linkId);
        if (!link.getOwner().getId().equals(actor.getId())) {
            throw new ApiException("Only the profile owner can revoke this authorization",
                    HttpStatus.FORBIDDEN);
        }
        if (link.getStatus() != ManagementStatus.ACTIVE
                && link.getStatus() != ManagementStatus.PENDING
                && link.getStatus() != ManagementStatus.EXPIRED) {
            throw new ApiException("This authorization is not active", HttpStatus.CONFLICT);
        }

        String previous = link.getStatus().name();
        link.setStatus(ManagementStatus.REVOKED);
        link.setRevokedAt(LocalDateTime.now());
        link.setUpdatedAt(LocalDateTime.now());
        revokePermissions(link);

        String reasonText = reason != null && !reason.isBlank() ? reason : "No reason provided";
        log(link, actor, "AUTHORIZATION_REVOKED", "status",
                previous, "REVOKED", ManagementPermissionType.FULL_MANAGEMENT);
        log(link, actor, "REVOKE_REASON", "revokeReason",
                "none", reasonText, ManagementPermissionType.VIEW);

        notificationService.createNotification(link.getManager().getId(),
                NotificationType.ROAD_MANAGER_REVOKED,
                "Road Manager access revoked",
                link.getOwner().getDisplayName() + " revoked your Road Manager access. Reason: " + reasonText,
                link.getId(), "/road-manager");

        // Create chat suggestion for manager explaining why access was revoked
        createChatSuggestion(link.getManager(), link, ChatSuggestionTrigger.ROAD_MANAGER_REQUEST_REVOKED,
                "Road Manager access revoked",
                link.getOwner().getDisplayName() + " has revoked your Road Manager access. " +
                        "Reason provided: " + reasonText + ". " +
                        "You can discuss this further via chat if needed.",
                "Open Chat", "/chat",
                Map.of("linkId", link.getId(), "ownerId", link.getOwner().getId()));

        pushRoadManagerEvent(link, "revoked");
        return linkRepository.save(link);
    }

    /**
     * Contextual chat prompts for the current user (unread first).
     */
    @Transactional(readOnly = true)
    public List<Map<String, Object>> chatSuggestions(User user, boolean unreadOnly) {
        if (user == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        List<ChatSuggestion> list = unreadOnly
                ? chatSuggestionRepository.findByUser_IdAndReadAtIsNullOrderByCreatedAtDesc(user.getId())
                : chatSuggestionRepository.findByUser_IdOrderByCreatedAtDesc(user.getId());
        List<Map<String, Object>> out = new ArrayList<>();
        for (ChatSuggestion s : list) {
            out.add(suggestionMap(s));
        }
        return out;
    }

    /** Marks a suggestion read. Scoped to the owner so users cannot touch others'. */
    @Transactional
    public Map<String, Object> markChatSuggestionRead(User user, Long suggestionId) {
        if (user == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        ChatSuggestion s = chatSuggestionRepository.findById(suggestionId)
                .orElseThrow(() -> new ApiException("Suggestion not found", HttpStatus.NOT_FOUND));
        if (!s.getUser().getId().equals(user.getId())) {
            throw new ApiException("This suggestion does not belong to you", HttpStatus.FORBIDDEN);
        }
        if (s.getReadAt() == null) {
            s.setReadAt(LocalDateTime.now());
            s = chatSuggestionRepository.save(s);
        }
        return suggestionMap(s);
    }

    private Map<String, Object> suggestionMap(ChatSuggestion s) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", s.getId());
        m.put("triggerType", s.getTriggerType().name());
        m.put("title", s.getTitle());
        m.put("body", s.getBody());
        m.put("actionLabel", s.getActionLabel());
        m.put("actionEndpoint", s.getActionEndpoint());
        m.put("actionPayload", s.getActionPayload());
        m.put("read", s.getReadAt() != null);
        m.put("createdAt", s.getCreatedAt());
        if (s.getLink() != null) {
            m.put("linkId", s.getLink().getId());
        }
        return m;
    }

    /**
     * Create a chat suggestion for a user.
     */
    private void createChatSuggestion(User user, ManagedProfileLink link,
                                      ChatSuggestionTrigger trigger, String title, String body,
                                      String actionLabel, String actionEndpoint, Map<String, Object> payload) {
        ChatSuggestion suggestion = new ChatSuggestion();
        suggestion.setUser(user);
        suggestion.setLink(link);
        suggestion.setTriggerType(trigger);
        suggestion.setTitle(title);
        suggestion.setBody(body);
        suggestion.setActionLabel(actionLabel);
        suggestion.setActionEndpoint(actionEndpoint);
        suggestion.setActionPayload(payload);
        chatSuggestionRepository.save(suggestion);

        // Mirror the suggestion to the other party so both sides see the same
        // "why did this happen" context.
        User peer = user.equals(link.getOwner()) ? link.getManager() : link.getOwner();
        if (peer != null && !peer.equals(user)) {
            try {
                ChatSuggestion mirrored = new ChatSuggestion();
                mirrored.setUser(peer);
                mirrored.setLink(link);
                mirrored.setTriggerType(trigger);
                mirrored.setTitle(title);
                mirrored.setBody(body);
                mirrored.setActionLabel(actionLabel);
                mirrored.setActionEndpoint(actionEndpoint);
                mirrored.setActionPayload(suggestion.getActionPayload());
                chatSuggestionRepository.save(mirrored);
            } catch (RuntimeException e) {
                // A mirror failure must never roll back the real action.
                log.warn("Could not mirror chat suggestion for link {}: {}", link.getId(), e.getMessage());
            }
        }
    }

    /**
     * Reads a string field, trimming it and enforcing a maximum length.
     * Returns {@code null} when absent or blank, so callers can treat
     * "not provided" and "empty" identically.
     */
    private String trimmed(Map<String, Object> data, String key, int maxLength) {
        Object raw = data.get(key);
        if (raw == null) return null;
        String value = String.valueOf(raw).trim();
        if (value.isEmpty()) return null;
        if (value.length() > maxLength) {
            throw new ApiException(
                    key + " must be " + maxLength + " characters or fewer",
                    HttpStatus.BAD_REQUEST);
        }
        return value;
    }

    /**
     * Strict enum parsing: an unrecognised value is a client error rather than
     * being silently dropped, so the caller never believes a field was saved.
     */
    private <E extends Enum<E>> E parseEnum(Class<E> type, String value, String field) {
        try {
            return Enum.valueOf(type, value.toUpperCase().replace(' ', '_'));
        } catch (IllegalArgumentException e) {
            throw new ApiException("Invalid " + field + " value: " + value,
                    HttpStatus.BAD_REQUEST);
        }
    }

    private String toJson(Map<String, Object> map) {
        try {
            return new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(map);
        } catch (Exception e) {
            return "{}";
        }
    }

    /**
     * Cryptographically random temporary password. Guarantees at least one
     * lowercase, uppercase, digit and symbol so it satisfies typical complexity
     * rules without needing to be weakened to accommodate them.
     */
    private String generateTempPassword() {
        String upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
        String lower = "abcdefghijkmnopqrstuvwxyz";
        String digits = "23456789";
        String symbols = "@#$%";
        String all = TEMP_PASSWORD_CHARS;

        StringBuilder sb = new StringBuilder(TEMP_PASSWORD_LENGTH);
        sb.append(upper.charAt(secureRandom.nextInt(upper.length())));
        sb.append(lower.charAt(secureRandom.nextInt(lower.length())));
        sb.append(digits.charAt(secureRandom.nextInt(digits.length())));
        sb.append(symbols.charAt(secureRandom.nextInt(symbols.length())));
        while (sb.length() < TEMP_PASSWORD_LENGTH) {
            sb.append(all.charAt(secureRandom.nextInt(all.length())));
        }
        // Shuffle so the guaranteed characters are not always in the first slots.
        char[] chars = sb.toString().toCharArray();
        for (int i = chars.length - 1; i > 0; i--) {
            int j = secureRandom.nextInt(i + 1);
            char tmp = chars[i];
            chars[i] = chars[j];
            chars[j] = tmp;
        }
        return new String(chars);
    }

    private void sendManagedAccountCredentials(User user, String tempPassword, String managerName) {
        String subject = sanitizeHeader("Your ROAD.rw account has been created by " + managerName);
        String safeName = escapeHtml(user.getDisplayName() != null && !user.getDisplayName().isBlank()
                ? user.getDisplayName() : user.getUsername());
        String html = shell(
                "Account Created",
                "Your ROAD.rw account is ready",
                "<p style=\"font-size:15px;line-height:1.6;color:#475569;margin:0;font-family:'DM Serif Display',Georgia,Cambria,serif;\">" +
                        "Hi " + safeName + ",<br/>" +
                        "A ROAD.rw account has been created for you by " + escapeHtml(managerName) +
                        " as part of their Road Manager service. You can now log in and manage your profile.</p>" +
                        otpCodeBlock(tempPassword) +
                        "<p style=\"font-size:13px;line-height:1.5;color:#64748b;margin:12px 0 0 0;font-family:'DM Serif Display',Georgia,Cambria,serif;\">" +
                        "Your login details:<br/>" +
                        "Email: " + escapeHtml(user.getEmail()) + "<br/>" +
                        "Username: @" + escapeHtml(user.getUsername()) + "<br/>" +
                        "Temporary Password: " + tempPassword + "</p>" +
                        "<p style=\"font-size:13px;line-height:1.5;color:#64748b;margin:12px 0 0 0;font-family:'DM Serif Display',Georgia,Cambria,serif;\">" +
                        "<strong>Important:</strong> Please log in and change your password immediately for security.</p>");

        deliver(user.getEmail(), subject, html, "managed-account-credentials");
    }

    // Reuse MailService helpers
    private String escapeHtml(String value) {
        if (value == null) return "";
        return value.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }

    private String sanitizeHeader(String value) {
        if (value == null || value.isBlank()) return "ROAD.rw Notification";
        return value.replaceAll("[\\r\\n\\t\\u0000]", " ").trim();
    }

    private String otpCodeBlock(String code) {
        java.util.List<String> groups = java.util.Arrays.asList(code.split("(?<=\\G.{3})"));
        String spaced = String.join("&nbsp;&nbsp;", groups);
        return "<div style=\"text-align:center;margin:22px 0 6px 0;\">" +
                "<span style=\"display:inline-block;background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:14px 28px;font-size:26px;font-weight:bold;letter-spacing:6px;color:#0b1220;font-family:'DM Serif Display',Georgia,Cambria,serif;\">" +
                spaced + "</span></div>";
    }

    private String shell(String eyebrow, String heading, String bodyHtml) {
        return "<!DOCTYPE html>" +
                "<html lang=\"en\">" +
                "<head><meta charset=\"UTF-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">" +
                "<title>" + escapeHtml(heading) + "</title></head>" +
                "<body style=\"margin:0;padding:0;background-color:#f3f4f6;font-family:'DM Serif Display',Georgia,Cambria,serif;\">" +
                "<table role=\"presentation\" width=\"100%\" cellspacing=\"0\" cellpadding=\"0\" style=\"background-color:#f3f4f6;padding:32px 12px;\">" +
                "<tr><td align=\"center\">" +
                "<table role=\"presentation\" width=\"600\" cellspacing=\"0\" cellpadding=\"0\" style=\"max-width:600px;width:100%;background-color:#ffffff;border-radius:14px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,0.08);\">" +
                "<tr><td style=\"background-color:#0b1220;padding:32px 40px;text-align:center;\">" +
                "<div style=\"font-size:28px;font-weight:bold;color:#fbbf24;letter-spacing:3px;font-family:'DM Serif Display',Georgia,Cambria,serif;\">ROAD<span style=\"color:#ffffff;\">.NET</span></div>" +
                "<div style=\"color:#94a3b8;font-size:11px;letter-spacing:4px;text-transform:uppercase;margin-top:6px;font-family:'DM Serif Display',Georgia,Cambria,serif;\">Human Connection Platform</div>" +
                "</td></tr>" +
                "<tr><td style=\"padding:40px 40px 8px 40px;text-align:center;\">" +
                "<div style=\"font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#f97316;font-weight:bold;font-family:'DM Serif Display',Georgia,Cambria,serif;\">" + escapeHtml(eyebrow) + "</div>" +
                "<h1 style=\"font-size:24px;line-height:1.3;color:#0b1220;margin:12px 0 8px 0;font-family:'DM Serif Display',Georgia,Cambria,serif;\">" + heading + "</h1>" +
                "</td></tr>" +
                "<tr><td style=\"padding:16px 40px 32px 40px;\">" + bodyHtml + "</td></tr>" +
                "<tr><td style=\"background-color:#0b1220;padding:24px 40px;text-align:center;\">" +
                "<div style=\"color:#e2e8f0;font-size:13px;font-family:'DM Serif Display',Georgia,Cambria,serif;\">Stay safe: never share your password or verification codes with anyone.</div>" +
                "<div style=\"color:#64748b;font-size:12px;margin-top:8px;font-family:'DM Serif Display',Georgia,Cambria,serif;\">&copy; ROAD.rw &middot; You're receiving this because it was requested from your account.</div>" +
                "</td></tr>" +
                "</table></td></tr></table></body></html>";
    }

    private void deliver(String to, String subject, String html, String kind) {
        mailService.sendNotification(to, subject, "", html);
    }
}
