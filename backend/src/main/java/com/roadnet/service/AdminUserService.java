package com.roadnet.service;

import com.roadnet.dto.AdminActivityLogItem;
import com.roadnet.dto.AdminUserDetail;
import com.roadnet.dto.AdminUserListItem;
import com.roadnet.dto.PagedResponse;
import com.roadnet.exception.ApiException;
import com.roadnet.model.AdminNote;
import com.roadnet.model.AuditLog;
import com.roadnet.model.Connection;
import com.roadnet.model.IntroductionRequest;
import com.roadnet.model.ModerationAction;
import com.roadnet.model.User;
import com.roadnet.model.enums.AccountType;
import com.roadnet.model.enums.ModerationActionType;
import com.roadnet.model.enums.Role;
import com.roadnet.model.enums.SubscriptionTier;
import com.roadnet.model.enums.UserStatus;
import com.roadnet.model.enums.VerificationLevel;
import com.roadnet.repository.AdminNoteRepository;
import com.roadnet.repository.ConnectionRepository;
import com.roadnet.repository.IntroductionRequestRepository;
import com.roadnet.repository.ModerationActionRepository;
import com.roadnet.repository.UserRepository;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
public class AdminUserService {

    private static final List<VerificationLevel> LEVEL_ORDER =
            List.of(VerificationLevel.EMAIL, VerificationLevel.PHONE, VerificationLevel.ID);

    private final UserRepository userRepository;
    private final AdminNoteRepository adminNoteRepository;
    private final ModerationActionRepository moderationActionRepository;
    private final IntroductionRequestRepository introductionRequestRepository;
    private final ConnectionRepository connectionRepository;
    private final AuditService auditService;
    private final PasswordEncoder passwordEncoder;
    private final com.roadnet.rewards.service.RewardsCoreService rewardsCore;

    public AdminUserService(UserRepository userRepository,
                            AdminNoteRepository adminNoteRepository,
                            ModerationActionRepository moderationActionRepository,
                            IntroductionRequestRepository introductionRequestRepository,
                            ConnectionRepository connectionRepository,
                            AuditService auditService,
                            PasswordEncoder passwordEncoder,
                            com.roadnet.rewards.service.RewardsCoreService rewardsCore) {
        this.userRepository = userRepository;
        this.adminNoteRepository = adminNoteRepository;
        this.moderationActionRepository = moderationActionRepository;
        this.introductionRequestRepository = introductionRequestRepository;
        this.connectionRepository = connectionRepository;
        this.auditService = auditService;
        this.passwordEncoder = passwordEncoder;
        this.rewardsCore = rewardsCore;
    }

    @Transactional(readOnly = true)
    public PagedResponse<AdminUserListItem> listUsers(String type, String status, String country,
                                                      LocalDateTime signupFrom, LocalDateTime signupTo,
                                                      String tier, String search, int page, int size, String sort) {
        Pageable pageable = buildPageable(page, size, sort);

        Specification<User> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (type != null && !type.isBlank()) {
                try {
                    predicates.add(cb.equal(root.get("accountType"), AccountType.valueOf(type.toUpperCase())));
                } catch (IllegalArgumentException ignored) {}
            }
            if (status != null && !status.isBlank()) {
                try {
                    predicates.add(cb.equal(root.get("status"), UserStatus.valueOf(status.toUpperCase())));
                } catch (IllegalArgumentException ignored) {}
            }
            if (country != null && !country.isBlank()) {
                predicates.add(cb.equal(root.get("country").get("name"), country));
            }
            if (signupFrom != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("createdAt"), signupFrom));
            }
            if (signupTo != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("createdAt"), signupTo));
            }
            if (tier != null && !tier.isBlank()) {
                try {
                    predicates.add(cb.equal(root.get("subscriptionTier"), SubscriptionTier.valueOf(tier.toUpperCase())));
                } catch (IllegalArgumentException ignored) {}
            }
            if (search != null && !search.isBlank()) {
                String like = "%" + search.toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("email")), like),
                        cb.like(cb.lower(root.get("displayName")), like),
                        cb.like(cb.lower(root.get("city")), like)
                ));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Page<User> result = userRepository.findAll(spec, pageable);
        List<AdminUserListItem> items = result.getContent().stream().map(this::toListItem).toList();
        return new PagedResponse<>(items, result.getTotalElements(), result.getTotalPages(),
                result.getNumber(), result.getSize(), result.isFirst(), result.isLast());
    }

    @Transactional(readOnly = true)
    public Map<String, Object> listAdminAccounts(String role, String search, int page, int size) {
        List<User> admins = userRepository.findAll().stream()
                .filter(u -> u.getRole() != null && u.getRole() != Role.USER)
                .filter(u -> role == null || role.isBlank() || u.getRole().name().equalsIgnoreCase(role))
                .filter(u -> {
                    if (search == null || search.isBlank()) return true;
                    String s = search.toLowerCase();
                    return (u.getEmail() != null && u.getEmail().toLowerCase().contains(s))
                            || (u.getDisplayName() != null && u.getDisplayName().toLowerCase().contains(s));
                })
                .sorted((a, b) -> (b.getCreatedAt() == null ? java.time.LocalDateTime.MIN : b.getCreatedAt())
                        .compareTo(a.getCreatedAt() == null ? java.time.LocalDateTime.MIN : a.getCreatedAt()))
                .toList();

        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);
        int from = Math.min(safePage * safeSize, admins.size());
        int to = Math.min(from + safeSize, admins.size());
        List<Map<String, Object>> items = admins.subList(from, to).stream().map(u -> {
            Map<String, Object> m = new java.util.LinkedHashMap<>();
            m.put("id", u.getId());
            m.put("email", u.getEmail());
            m.put("displayName", u.getDisplayName());
            m.put("role", u.getRole() == null ? null : u.getRole().name());
            m.put("status", u.getStatus() == null ? null : u.getStatus().name());
            m.put("verified", u.isVerified());
            m.put("createdAt", u.getCreatedAt());
            m.put("lastActiveAt", u.getLastActiveAt());
            m.put("twoFactorEnabled", false);
            return m;
        }).toList();

        Map<String, Object> result = new java.util.LinkedHashMap<>();
        result.put("items", items);
        result.put("total", admins.size());
        result.put("page", safePage);
        result.put("size", safeSize);
        return result;
    }

    @Transactional
    public Map<String, Object> createAdminAccount(Map<String, Object> payload, Long adminUserId, String ip) {
        String email = String.valueOf(payload.getOrDefault("email", ""));
        String displayName = String.valueOf(payload.getOrDefault("displayName", ""));
        String roleName = String.valueOf(payload.getOrDefault("role", "SUPPORT_AGENT"));
        String password = String.valueOf(payload.getOrDefault("password", ""));

        if (email.isBlank() || displayName.isBlank() || password.isBlank()) {
            throw new ApiException("Email, display name and password are required", HttpStatus.BAD_REQUEST);
        }
        if (userRepository.findByEmail(email).isPresent()) {
            throw new ApiException("Email already registered: " + email, HttpStatus.CONFLICT);
        }

        Role role;
        try {
            role = Role.valueOf(roleName.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new ApiException("Invalid role: " + roleName, HttpStatus.BAD_REQUEST);
        }
        if (role == Role.USER) {
            throw new ApiException("Cannot create a regular user as an admin account", HttpStatus.BAD_REQUEST);
        }

        User admin = new User();
        admin.setEmail(email);
        admin.setUsername(User.usernameFromEmail(email));
        admin.setDisplayName(displayName);
        admin.setPasswordHash(passwordEncoder.encode(password));
        admin.setRole(role);
        admin.setDob(java.time.LocalDate.of(2000, 1, 1));
        admin.setGender(com.roadnet.model.enums.Gender.UNDISCLOSED);
        admin.setAccountType(AccountType.INDIVIDUAL);
        admin = userRepository.save(admin);

        auditService.record(adminUserId, "CREATE_ADMIN", "ADMIN_USER", String.valueOf(admin.getId()),
                null, Map.of("email", email, "role", role.name()), ip);

        Map<String, Object> m = new java.util.LinkedHashMap<>();
        m.put("id", admin.getId());
        m.put("email", admin.getEmail());
        m.put("displayName", admin.getDisplayName());
        m.put("role", admin.getRole().name());
        m.put("status", admin.getStatus().name());
        m.put("verified", admin.isVerified());
        m.put("createdAt", admin.getCreatedAt());
        m.put("twoFactorEnabled", false);
        return m;
    }

    @Transactional
    public Map<String, Object> updateAdminAccount(Long id, Map<String, Object> payload, Long adminUserId, String ip) {
        User admin = userRepository.findById(id)
                .orElseThrow(() -> new ApiException("Admin user not found: " + id, HttpStatus.NOT_FOUND));
        if (admin.getRole() == null || admin.getRole() == Role.USER) {
            throw new ApiException("User is not an admin account", HttpStatus.BAD_REQUEST);
        }
        Map<String, Object> before = new java.util.LinkedHashMap<>();
        before.put("email", admin.getEmail());
        before.put("displayName", admin.getDisplayName());
        before.put("role", admin.getRole().name());

        if (payload.containsKey("displayName") && !String.valueOf(payload.get("displayName")).isBlank()) {
            admin.setDisplayName(String.valueOf(payload.get("displayName")));
        }
        if (payload.containsKey("role")) {
            try {
                Role newRole = Role.valueOf(String.valueOf(payload.get("role")).toUpperCase());
                if (newRole == Role.USER) throw new IllegalArgumentException();
                admin.setRole(newRole);
            } catch (IllegalArgumentException e) {
                throw new ApiException("Invalid admin role", HttpStatus.BAD_REQUEST);
            }
        }
        if (payload.containsKey("password") && !String.valueOf(payload.get("password")).isBlank()) {
            admin.setPasswordHash(passwordEncoder.encode(String.valueOf(payload.get("password"))));
        }
        admin = userRepository.save(admin);

        auditService.record(adminUserId, "UPDATE_ADMIN", "ADMIN_USER", String.valueOf(id),
                before, Map.of("email", admin.getEmail(), "displayName", admin.getDisplayName(),
                        "role", admin.getRole().name()), ip);

        Map<String, Object> m = new java.util.LinkedHashMap<>();
        m.put("id", admin.getId());
        m.put("email", admin.getEmail());
        m.put("displayName", admin.getDisplayName());
        m.put("role", admin.getRole().name());
        m.put("status", admin.getStatus().name());
        m.put("verified", admin.isVerified());
        m.put("lastActiveAt", admin.getLastActiveAt());
        m.put("twoFactorEnabled", false);
        return m;
    }

    @Transactional
    public void deleteAdminAccount(Long id, Long adminUserId, String ip) {
        User admin = userRepository.findById(id)
                .orElseThrow(() -> new ApiException("Admin user not found: " + id, HttpStatus.NOT_FOUND));
        if (admin.getRole() == null || admin.getRole() == Role.USER) {
            throw new ApiException("User is not an admin account", HttpStatus.BAD_REQUEST);
        }
        auditService.record(adminUserId, "DELETE_ADMIN", "ADMIN_USER", String.valueOf(id),
                Map.of("email", admin.getEmail(), "role", admin.getRole().name()), null, ip);
        userRepository.delete(admin);
    }

    @Transactional(readOnly = true)
    public List<String> distinctCountries() {
        return userRepository.findAll().stream()
                .map(u -> u.getCountry() == null ? null : u.getCountry().getName())
                .filter(c -> c != null && !c.isBlank())
                .distinct()
                .sorted()
                .toList();
    }

    @Transactional
    public Map<String, Object> bulkAction(Long adminUserId, List<Long> userIds, String action, String ip) {
        if (userIds == null || userIds.isEmpty()) {
            throw new ApiException("No user ids provided", HttpStatus.BAD_REQUEST);
        }
        String normalized = action == null ? "" : action.toUpperCase();
        int affected = 0;
        List<Map<String, Object>> exportRows = new ArrayList<>();

        for (Long id : userIds) {
            User user = userRepository.findById(id)
                    .orElseThrow(() -> new ApiException("User not found: " + id, HttpStatus.NOT_FOUND));
            switch (normalized) {
                case "SUSPEND" -> {
                    user.setStatus(UserStatus.SUSPENDED);
                    // Without this the member's existing JWTs kept working until
                    // they expired naturally, so a bulk suspend did not actually
                    // suspend anyone already signed in.
                    user.revokeSessions();
                    ModerationAction ma = new ModerationAction();
                    ma.setUserId(id);
                    ma.setAdminUserId(adminUserId);
                    ma.setActionType(ModerationActionType.SUSPEND);
                    ma.setReason("Bulk action: suspend");
                    ma.setDurationDays(null);
                    moderationActionRepository.save(ma);
                    affected++;
                }
                case "VERIFY" -> {
                    if (!user.isVerified()) {
                        user.setVerified(true);
                        if (LEVEL_ORDER.indexOf(user.getVerificationLevel()) < LEVEL_ORDER.indexOf(VerificationLevel.EMAIL)) {
                            user.setVerificationLevel(VerificationLevel.EMAIL);
                        }
                    }
                    affected++;
                }
                case "EXPORT" -> {
                    exportRows.add(Map.of(
                            "id", id, "email", user.getEmail(), "displayName", user.getDisplayName(),
                            "accountType", user.getAccountType().name(), "status", user.getStatus().name(),
                            "country", user.getCountry() == null || user.getCountry().getName() == null ? "" : user.getCountry().getName(),
                            "verified", user.isVerified(), "createdAt", user.getCreatedAt() == null ? "" : user.getCreatedAt().toString()
                    ));
                    affected++;
                }
                default -> throw new ApiException("Unknown bulk action: " + action, HttpStatus.BAD_REQUEST);
            }
            userRepository.save(user);
        }

        String entityId = userIds.stream().map(String::valueOf).reduce((a, b) -> a + "," + b).orElse("");
        auditService.record(adminUserId, "BULK_" + normalized, "USER", entityId, null, Map.of("count", affected), ip);

        if (normalized.equals("EXPORT")) {
            return Map.of("action", "EXPORT", "users", exportRows, "count", affected);
        }
        return Map.of("action", normalized, "affected", affected);
    }

    @Transactional(readOnly = true)
    public AdminUserDetail getUserDetail(Long id) {
        User user = requireUser(id);
        return toDetail(user, true);
    }

    @Transactional(readOnly = true)
    public PagedResponse<AdminActivityLogItem> getActivityLog(Long userId, int page, int size) {
        requireUser(userId);
        List<AdminActivityLogItem> items = new ArrayList<>();

        // Logins → not yet tracked, gracefully empty.
        // Introductions (real if any exist)
        for (IntroductionRequest req : introductionRequestRepository.findBySenderId(userId)) {
            items.add(new AdminActivityLogItem("Introductions", "SENT",
                    "Introduction request sent to user #" + req.getRecipientId(),
                    req.getCreatedAt(), req.getStatus().name()));
        }
        for (IntroductionRequest req : introductionRequestRepository.findByRecipientId(userId)) {
            items.add(new AdminActivityLogItem("Introductions", "RECEIVED",
                    "Introduction request received from user #" + req.getSenderId(),
                    req.getCreatedAt(), req.getStatus().name()));
        }

        // Connections (real if any exist)
        for (Connection c : connectionRepository.findAll()) {
            if (c.getUserAId().equals(userId)) {
                items.add(new AdminActivityLogItem("Connections", "CONNECTED",
                        "Connected with user #" + c.getUserBId(), c.getCreatedAt(), "accepted"));
            } else if (c.getUserBId().equals(userId)) {
                items.add(new AdminActivityLogItem("Connections", "CONNECTED",
                        "Connected with user #" + c.getUserAId(), c.getCreatedAt(), "accepted"));
            }
        }

        // Moderation history (real)
        for (ModerationAction ma : moderationActionRepository.findByUserIdOrderByCreatedAtDesc(userId)) {
            items.add(new AdminActivityLogItem("Moderation", ma.getActionType().name(),
                    ma.getReason(), ma.getCreatedAt(), mapModerationStatus(ma.getActionType())));
        }

        // Admin note additions
        for (AdminNote note : adminNoteRepository.findByUserIdOrderByCreatedAtDesc(userId)) {
            items.add(new AdminActivityLogItem("Notes", "ADMIN_NOTE",
                    note.getNote(), note.getCreatedAt(), "info"));
        }

        // Bookings & Reports → modules not built yet, stay empty.
        items.sort((a, b) -> b.getCreatedAt().compareTo(a.getCreatedAt()));
        int from = Math.min(page * size, items.size());
        int to = Math.min(from + size, items.size());
        List<AdminActivityLogItem> paged = items.subList(from, to);
        int totalPages = size > 0 ? (items.size() + size - 1) / size : 0;
        boolean first = page == 0;
        boolean last = (page + 1) >= totalPages;
        return new PagedResponse<AdminActivityLogItem>(paged, items.size(), totalPages, page, size, first, last);
    }

    @Transactional(readOnly = true)
    public PagedResponse<Map<String, Object>> getSubscriptionHistory(Long userId, int page, int size) {
        requireUser(userId);
        return new PagedResponse<Map<String, Object>>(new ArrayList<>(), 0, 0, page, size, true, true);
    }

    @Transactional(readOnly = true)
    public PagedResponse<Map<String, Object>> getConnections(Long userId, int page, int size) {
        requireUser(userId);
        return new PagedResponse<Map<String, Object>>(new ArrayList<>(), 0, 0, page, size, true, true);
    }

    @Transactional
    public void verify(Long adminUserId, Long userId, String channel, boolean approve, String ip) {
        User user = requireUser(userId);
        UserStatus before = user.getStatus();

        VerificationLevel requested;
        try {
            requested = VerificationLevel.valueOf(channel.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new ApiException("Invalid verify channel: " + channel, HttpStatus.BAD_REQUEST);
        }

        if (approve) {
            user.setVerified(true);
            int currentIdx = LEVEL_ORDER.indexOf(user.getVerificationLevel());
            int requestedIdx = LEVEL_ORDER.indexOf(requested);
            if (requestedIdx > currentIdx) {
                user.setVerificationLevel(requested);
            }
            if (requested == VerificationLevel.PHONE || requested == VerificationLevel.ID) {
                rewardsCore.award(userId,
                        requested == VerificationLevel.ID ? com.roadnet.rewards.model.PointsAction.IDENTITY_VERIFIED
                                : com.roadnet.rewards.model.PointsAction.PHONE_VERIFIED,
                        "ADMIN_VERIFY_" + requested, userId,
                        requested == VerificationLevel.ID ? 30 : 10,
                        requested == VerificationLevel.ID ? "Identity verification approved"
                                : "Phone verification approved");
                if (requested == VerificationLevel.ID) {
                    rewardsCore.referrerIdentityCredit(userId);
                }
            }
        } else {
            user.setVerified(false);
            if (user.getVerificationLevel() == requested) {
                int currentIdx = LEVEL_ORDER.indexOf(user.getVerificationLevel());
                if (currentIdx > 0) {
                    user.setVerificationLevel(LEVEL_ORDER.get(currentIdx - 1));
                } else {
                    user.setVerificationLevel(VerificationLevel.EMAIL);
                }
            }
        }
        userRepository.save(user);

        ModerationAction ma = new ModerationAction();
        ma.setUserId(userId);
        ma.setAdminUserId(adminUserId);
        ma.setActionType(approve ? ModerationActionType.WARN : ModerationActionType.WARN);
        ma.setReason((approve ? "Verified " : "Rejected verification for ") + channel);
        ma.setDurationDays(null);
        moderationActionRepository.save(ma);

        auditService.record(adminUserId, "VERIFY_" + channel + (approve ? "_APPROVE" : "_REJECT"),
                "USER", String.valueOf(userId), Map.of("status", before.name(), "verified", !approve),
                Map.of("status", user.getStatus().name(), "verified", approve), ip);
    }

    @Transactional
    public Map<String, String> moderate(Long adminUserId, Long userId, String actionType, String reason,
                                        Integer durationDays, String ip) {
        User user = requireUser(userId);
        UserStatus before = user.getStatus();

        ModerationActionType type;
        try {
            type = ModerationActionType.valueOf(actionType.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new ApiException("Invalid moderation action: " + actionType, HttpStatus.BAD_REQUEST);
        }

        ModerationAction ma = new ModerationAction();
        ma.setUserId(userId);
        ma.setAdminUserId(adminUserId);
        ma.setActionType(type);
        ma.setReason(reason);
        ma.setDurationDays(type == ModerationActionType.SUSPEND ? durationDays : null);
        moderationActionRepository.save(ma);

        switch (type) {
            case WARN -> { /* status unchanged */ }
            case SUSPEND -> {
                user.setStatus(UserStatus.SUSPENDED);
                user.revokeSessions();
            }
            case BAN -> {
                user.setStatus(UserStatus.BANNED);
                user.revokeSessions();
            }
            case REINSTATE -> user.setStatus(UserStatus.ACTIVE);
            case DELETE -> anonymize(user);
        }
        userRepository.save(user);

        auditService.record(adminUserId, type.name(), "USER", String.valueOf(userId),
                Map.of("status", before.name(), "reason", reason),
                Map.of("status", user.getStatus().name(), "reason", reason), ip);

        return Map.of("action", type.name(), "status", user.getStatus().name());
    }

    @Transactional
    public AdminNote addNote(Long adminUserId, Long userId, String note, String ip) {
        requireUser(userId);
        AdminNote entity = new AdminNote();
        entity.setUserId(userId);
        entity.setAdminUserId(adminUserId);
        entity.setNote(note);
        entity = adminNoteRepository.save(entity);

        auditService.record(adminUserId, "ADD_NOTE", "USER", String.valueOf(userId), null, Map.of("note", note), ip);
        return entity;
    }

    @Transactional(readOnly = true)
    public List<AdminNote> getNotes(Long userId) {
        return adminNoteRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

@Transactional(readOnly = true)
    public PagedResponse<AuditLog> getAuditTrail(Long userId, int page, int size) {
        Pageable pageable = buildPageable(page, size, null);
        Page<AuditLog> p = auditService.findByEntity("USER", String.valueOf(userId), pageable);
        return new PagedResponse<AuditLog>(p.getContent(), p.getTotalElements(), p.getTotalPages(), page, size, p.isFirst(), p.isLast());
    }

    private User requireUser(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ApiException("User not found: " + id, HttpStatus.NOT_FOUND));
    }

    private void anonymize(User user) {
        user.setEmail("deleted." + user.getId() + "@roadnet.local");
        user.setDisplayName("Deleted Account");
        user.setVerified(false);
        user.setStatus(UserStatus.BANNED);
        user.revokeSessions();
        user.setPhone(null);
        user.setCountry(null);
        user.setCity(null);
        user.setBio(null);
    }

    private static final java.util.Set<String> SORTABLE_USER_FIELDS = java.util.Set.of(
            "id", "email", "displayName", "username", "status", "subscriptionTier",
            "createdAt", "lastActiveAt", "role", "accountType", "verified", "country");

    private Pageable buildPageable(int page, int size, String sort) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);
        if (sort == null || sort.isBlank()) {
            return PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt"));
        }
        String[] parts = sort.split(",");
        String field = parts[0].trim();
        // Whitelist the sortable properties. An unknown field made Spring Data
        // raise PropertyReferenceException, which the generic handler turned into
        // a 500; a bad client query parameter must be a 400, not a server fault.
        if (!SORTABLE_USER_FIELDS.contains(field)) {
            throw new ApiException("Unsupported sort field: " + field, HttpStatus.BAD_REQUEST);
        }
        Sort.Direction dir = parts.length > 1 && parts[1].trim().equalsIgnoreCase("asc")
                ? Sort.Direction.ASC : Sort.Direction.DESC;
        return PageRequest.of(safePage, safeSize, Sort.by(dir, field));
    }

    private AdminUserListItem toListItem(User u) {
        AdminUserListItem item = new AdminUserListItem();
        item.setId(u.getId());
        item.setEmail(u.getEmail());
        item.setDisplayName(u.getDisplayName());
        item.setAccountType(u.getAccountType() == null ? null : u.getAccountType().name());
        item.setStatus(u.getStatus() == null ? null : u.getStatus().name());
        item.setVerified(u.isVerified());
        item.setCountry(u.getCountry() == null ? null : u.getCountry().getName());
        item.setSubscriptionTier(u.getSubscriptionTier() == null ? null : u.getSubscriptionTier().name());
        item.setCreatedAt(u.getCreatedAt());
        item.setLastActiveAt(u.getLastActiveAt());
        item.setRole(u.getRole() == null ? null : u.getRole().name());
        return item;
    }

    private AdminUserDetail toDetail(User u, boolean maskPhone) {
        AdminUserDetail d = new AdminUserDetail();
        d.setId(u.getId());
        d.setEmail(u.getEmail());
        d.setDisplayName(u.getDisplayName());
        d.setPhone(maskPhone ? maskPhone(u.getPhone()) : u.getPhone());
        d.setPhoneMasked(maskPhone && u.getPhone() != null);
        d.setDob(u.getDob() == null ? null : u.getDob().toString());
        d.setGender(u.getGender() == null ? null : u.getGender().name());
        d.setCountry(u.getCountry() == null ? null : u.getCountry().getName());
        d.setCity(u.getCity());
        d.setLanguages(u.getLanguages() == null ? null
                : u.getLanguages().stream().map(com.roadnet.model.Language::getName).toList());
        d.setMaritalStatus(u.getMaritalStatus() == null ? null : u.getMaritalStatus().name());
        d.setProfession(u.getProfession());
        d.setBio(u.getBio());
        d.setVerified(u.isVerified());
        d.setRole(u.getRole() == null ? null : u.getRole().name());
        d.setAccountType(u.getAccountType() == null ? null : u.getAccountType().name());
        d.setStatus(u.getStatus() == null ? null : u.getStatus().name());
        d.setVerificationLevel(u.getVerificationLevel() == null ? null : u.getVerificationLevel().name());
        d.setSubscriptionTier(u.getSubscriptionTier() == null ? null : u.getSubscriptionTier().name());
        d.setCreatedAt(u.getCreatedAt());
        d.setLastActiveAt(u.getLastActiveAt());
        return d;
    }

    static String maskPhone(String phone) {
        if (phone == null || phone.isBlank()) return null;
        String digits = phone.replaceAll("[^0-9]", "");
        if (digits.length() < 4) return "***";
        String last4 = digits.substring(digits.length() - 4);
        String prefix = phone.replaceAll("[0-9]", "");
        String masked = "***".repeat(Math.max(1, (int) Math.ceil((digits.length() - 4) / 3.0)));
        return prefix + masked + " " + last4;
    }

    private String mapModerationStatus(ModerationActionType type) {
        return switch (type) {
            case SUSPEND, BAN, DELETE -> "flagged";
            case REINSTATE -> "resolved";
            default -> "info";
        };
    }
}