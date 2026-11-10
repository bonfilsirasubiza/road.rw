package com.roadnet.service;

import com.roadnet.dto.PagedResponse;
import com.roadnet.exception.ApiException;
import com.roadnet.model.BlockRelationship;
import com.roadnet.model.Connection;
import com.roadnet.model.ConnectionDispute;
import com.roadnet.model.IntroductionRateLimitConfig;
import com.roadnet.model.IntroductionRequest;
import com.roadnet.model.User;
import com.roadnet.repository.BlockRelationshipRepository;
import com.roadnet.repository.ConnectionDisputeRepository;
import com.roadnet.repository.ConnectionRepository;
import com.roadnet.repository.IntroductionRateLimitConfigRepository;
import com.roadnet.repository.IntroductionRequestRepository;
import com.roadnet.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class ConnectionOversightService {

    private final UserRepository userRepository;
    private final IntroductionRequestRepository introRepository;
    private final ConnectionRepository connectionRepository;
    private final ConnectionDisputeRepository disputeRepository;
    private final BlockRelationshipRepository blockRepository;
    private final IntroductionRateLimitConfigRepository rateLimitRepository;
    private final AuditService auditService;

    public ConnectionOversightService(UserRepository userRepository,
                                      IntroductionRequestRepository introRepository,
                                      ConnectionRepository connectionRepository,
                                      ConnectionDisputeRepository disputeRepository,
                                      BlockRelationshipRepository blockRepository,
                                      IntroductionRateLimitConfigRepository rateLimitRepository,
                                      AuditService auditService) {
        this.userRepository = userRepository;
        this.introRepository = introRepository;
        this.connectionRepository = connectionRepository;
        this.disputeRepository = disputeRepository;
        this.blockRepository = blockRepository;
        this.rateLimitRepository = rateLimitRepository;
        this.auditService = auditService;
    }

    // ---- Introductions log ----

    @Transactional(readOnly = true)
    public PagedResponse<Map<String, Object>> listIntroductions(String status, Long userId, String search, int page, int size) {
        List<IntroductionRequest> all = introRepository.findAll().stream()
                .sorted((a, b) -> b.getCreatedAt().compareTo(a.getCreatedAt()))
                .filter(r -> status == null || status.isBlank() || r.getStatus().name().equalsIgnoreCase(status))
                .filter(r -> userId == null || r.getSenderId().equals(userId) || r.getRecipientId().equals(userId))
                .filter(r -> search == null || search.isBlank()
                        || matchesSearch(r, search))
                .toList();
        return page(all, page, size, this::introRow);
    }

    private boolean matchesSearch(IntroductionRequest r, String search) {
        String s = search.toLowerCase();
        User sender = userRepository.findById(r.getSenderId()).orElse(null);
        User recipient = userRepository.findById(r.getRecipientId()).orElse(null);
        return (sender != null && sender.getDisplayName().toLowerCase().contains(s))
                || (recipient != null && recipient.getDisplayName().toLowerCase().contains(s))
                || (r.getMessage() != null && r.getMessage().toLowerCase().contains(s));
    }

    private Map<String, Object> introRow(IntroductionRequest r) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", r.getId());
        row.put("fromUserId", r.getSenderId());
        row.put("toUserId", r.getRecipientId());
        row.put("fromName", name(r.getSenderId()));
        row.put("toName", name(r.getRecipientId()));
        row.put("message", r.getMessage());
        row.put("status", r.getStatus().name());
        row.put("createdAt", r.getCreatedAt());
        return row;
    }

    // ---- Abuse queue (users sending excessive requests) ----

    @Transactional(readOnly = true)
    public List<Map<String, Object>> abuseQueue() {
        Map<Long, Long> sentToday = new LinkedHashMap<>();
        LocalDate today = LocalDate.now();
        LocalDateTime start = today.atStartOfDay();
        for (IntroductionRequest r : introRepository.findAll()) {
            if (r.getCreatedAt() != null && !r.getCreatedAt().isBefore(start)) {
                sentToday.merge(r.getSenderId(), 1L, Long::sum);
            }
        }
        List<Map<String, Object>> result = new ArrayList<>();
        sentToday.forEach((uid, count) -> {
            if (count >= 10) {
                Map<String, Object> row = new LinkedHashMap<>();
                row.put("userId", uid);
                row.put("displayName", name(uid));
                row.put("email", email(uid));
                row.put("sentToday", count);
                result.add(row);
            }
        });
        result.sort((a, b) -> Long.compare((Long) b.get("sentToday"), (Long) a.get("sentToday")));
        return result;
    }

    // ---- Rate limits ----

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listRateLimits() {
        List<Map<String, Object>> result = new ArrayList<>();
        for (IntroductionRateLimitConfig cfg : rateLimitRepository.findAll()) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", cfg.getId());
            row.put("tier", cfg.getTier());
            row.put("maxPerDay", cfg.getMaxPerDay());
            result.add(row);
        }
        return result;
    }

    @Transactional
    public Map<String, Object> updateRateLimit(Long adminId, String tier, int maxPerDay, String ip) {
        IntroductionRateLimitConfig cfg = rateLimitRepository.findByTier(tier).orElseGet(() -> {
            IntroductionRateLimitConfig c = new IntroductionRateLimitConfig();
            c.setTier(tier);
            return c;
        });
        int before = cfg.getMaxPerDay();
        cfg.setMaxPerDay(Math.max(0, maxPerDay));
        rateLimitRepository.save(cfg);
        auditService.record(adminId, "INTRO_RATE_LIMIT_UPDATE", "INTRODUCTION_RATE_LIMIT_CONFIG",
                tier, Map.of("maxPerDay", before), Map.of("maxPerDay", cfg.getMaxPerDay()), ip);
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("tier", cfg.getTier());
        row.put("maxPerDay", cfg.getMaxPerDay());
        return row;
    }

    // ---- Connections registry ----

    @Transactional(readOnly = true)
    public PagedResponse<Map<String, Object>> listConnections(String status, String search, int page, int size) {
        List<Connection> all = connectionRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(c -> status == null || status.isBlank() || connectionStatus(c).equalsIgnoreCase(status))
                .filter(c -> search == null || search.isBlank()
                        || c.getConnectionCode().toLowerCase().contains(search.toLowerCase())
                        || nameMatches(c.getUserAId(), search) || nameMatches(c.getUserBId(), search))
                .toList();
        return page(all, page, size, this::connectionRow);
    }

    private boolean nameMatches(Long uid, String search) {
        String s = search.toLowerCase();
        User u = userRepository.findById(uid).orElse(null);
        return u != null && u.getDisplayName().toLowerCase().contains(s);
    }

    private Map<String, Object> connectionRow(Connection c) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", c.getId());
        row.put("connectionCode", c.getConnectionCode());
        row.put("userAId", c.getUserAId());
        row.put("userBId", c.getUserBId());
        row.put("userAName", name(c.getUserAId()));
        row.put("userBName", name(c.getUserBId()));
        row.put("status", connectionStatus(c));
        row.put("createdAt", c.getCreatedAt());
        row.put("openDisputes", countOpenDisputes(c.getId()));
        return row;
    }

    private long countOpenDisputes(Long connectionId) {
        return disputeRepository.findByConnectionId(connectionId).stream()
                .filter(d -> d.getStatus() != com.roadnet.model.enums.ConnectionDisputeStatus.RESOLVED)
                .count();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> connectionLookup(String code) {
        Connection c = connectionRepository.findByConnectionCode(code)
                .orElseThrow(() -> new ApiException("Connection not found: " + code, HttpStatus.NOT_FOUND));
        return connectionRow(c);
    }

    // ---- Disputes ----

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listDisputes(Long connectionId) {
        return disputeRepository.findByConnectionId(connectionId).stream()
                .map(this::disputeRow)
                .toList();
    }

    private Map<String, Object> disputeRow(ConnectionDispute d) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", d.getId());
        row.put("connectionId", d.getConnectionId());
        row.put("raisedByUserId", d.getRaisedByUserId());
        row.put("raisedByName", name(d.getRaisedByUserId()));
        row.put("description", d.getDescription());
        row.put("status", d.getStatus().name());
        row.put("resolutionNotes", d.getResolutionNotes());
        row.put("resolvedByAdminId", d.getResolvedByAdminId());
        row.put("createdAt", d.getCreatedAt());
        row.put("resolvedAt", d.getResolvedAt());
        return row;
    }

    @Transactional
    public Map<String, Object> resolveDispute(Long adminId, Long connectionId, Long disputeId, String resolutionNotes, String ip) {
        ConnectionDispute d = disputeRepository.findById(disputeId)
                .orElseThrow(() -> new ApiException("Dispute not found: " + disputeId, HttpStatus.NOT_FOUND));
        com.roadnet.model.enums.ConnectionDisputeStatus before = d.getStatus();
        d.setStatus(com.roadnet.model.enums.ConnectionDisputeStatus.RESOLVED);
        d.setResolutionNotes(resolutionNotes);
        d.setResolvedByAdminId(adminId);
        d.setResolvedAt(LocalDateTime.now());
        disputeRepository.save(d);
        auditService.record(adminId, "DISPUTE_RESOLVE", "CONNECTION_DISPUTE",
                String.valueOf(disputeId), Map.of("status", before.name()),
                Map.of("status", d.getStatus().name(), "notes", resolutionNotes), ip);
        return disputeRow(d);
    }

    // ---- Blocks (admin/investigation only — never exposed to users) ----

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listBlocks(Long userId) {
        List<BlockRelationship> rows;
        if (userId != null) {
            rows = new ArrayList<>();
            rows.addAll(blockRepository.findByBlockerUserId(userId));
            rows.addAll(blockRepository.findByBlockedUserId(userId));
            rows.sort((a, b) -> b.getCreatedAt().compareTo(a.getCreatedAt()));
        } else {
            rows = blockRepository.findAllByOrderByCreatedAtDesc();
        }
        return rows.stream().map(this::blockRow).toList();
    }

    private Map<String, Object> blockRow(BlockRelationship b) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", b.getId());
        row.put("blockerUserId", b.getBlockerUserId());
        row.put("blockedUserId", b.getBlockedUserId());
        row.put("blockerName", name(b.getBlockerUserId()));
        row.put("blockedName", name(b.getBlockedUserId()));
        row.put("createdAt", b.getCreatedAt());
        return row;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> blockPatterns() {
        List<BlockRelationship> all = blockRepository.findAll();
        Set<String> seen = new LinkedHashSet<>();
        List<Map<String, Object>> result = new ArrayList<>();
        for (BlockRelationship a : all) {
            String fwd = a.getBlockerUserId() + ":" + a.getBlockedUserId();
            String rev = a.getBlockedUserId() + ":" + a.getBlockerUserId();
            if (seen.contains(fwd) || seen.contains(rev)) continue;
            if (blockRepository.findByBlockerUserIdAndBlockedUserId(a.getBlockedUserId(), a.getBlockerUserId()).isPresent()) {
                seen.add(fwd);
                seen.add(rev);
                Map<String, Object> row = new LinkedHashMap<>();
                row.put("userIdA", a.getBlockerUserId());
                row.put("userIdB", a.getBlockedUserId());
                row.put("nameA", name(a.getBlockerUserId()));
                row.put("nameB", name(a.getBlockedUserId()));
                row.put("mutual", true);
                row.put("signal", "MUTUAL_BLOCK");
                result.add(row);
            }
        }
        return result;
    }

    // ---- helpers ----

    private String name(Long uid) {
        return userRepository.findById(uid).map(User::getDisplayName).orElse("User " + uid);
    }

    private String connectionStatus(Connection c) {
        return c.isActive() ? "ACTIVE" : "CLOSED";
    }

    private String email(Long uid) {
        return userRepository.findById(uid).map(User::getEmail).orElse(null);
    }

    private <T> PagedResponse<Map<String, Object>> page(List<T> all, int page, int size,
                                                        java.util.function.Function<T, Map<String, Object>> mapper) {
        int total = all.size();
        int pages = size <= 0 ? 1 : (int) Math.ceil((double) total / size);
        int from = Math.max(0, Math.min(total, page * size));
        int to = Math.min(total, from + size);
        List<Map<String, Object>> content = all.subList(from, to).stream().map(mapper).toList();
        return new PagedResponse<>(content, total, pages, page, size, page == 0, page >= pages - 1);
    }
}
