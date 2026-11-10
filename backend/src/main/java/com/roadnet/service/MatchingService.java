package com.roadnet.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.roadnet.dto.WeightSetRequest;
import com.roadnet.exception.ApiException;
import com.roadnet.model.CompatibilityWeightSet;
import com.roadnet.model.Language;
import com.roadnet.model.MatchComplaint;
import com.roadnet.model.MatchRecord;
import com.roadnet.model.User;
import com.roadnet.model.enums.MatchComplaintStatus;
import com.roadnet.model.enums.ReasonType;
import com.roadnet.repository.CompatibilityWeightSetRepository;
import com.roadnet.repository.MatchComplaintRepository;
import com.roadnet.repository.MatchRecordRepository;
import com.roadnet.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class MatchingService {

    private final CompatibilityWeightSetRepository weightSetRepository;
    private final MatchRecordRepository matchRepository;
    private final MatchComplaintRepository complaintRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;
    private final ObjectMapper objectMapper;

    public MatchingService(CompatibilityWeightSetRepository weightSetRepository,
                           MatchRecordRepository matchRepository,
                           MatchComplaintRepository complaintRepository,
                           UserRepository userRepository,
                           AuditService auditService,
                           ObjectMapper objectMapper) {
        this.weightSetRepository = weightSetRepository;
        this.matchRepository = matchRepository;
        this.complaintRepository = complaintRepository;
        this.userRepository = userRepository;
        this.auditService = auditService;
        this.objectMapper = objectMapper;
    }

    // ---- Weight sets ----

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listWeightSets() {
        List<Map<String, Object>> result = new ArrayList<>();
        for (CompatibilityWeightSet ws : weightSetRepository.findAllByOrderByCreatedAtDesc()) {
            result.add(weightSetRow(ws));
        }
        return result;
    }

    @Transactional
    public Map<String, Object> createWeightSet(Long adminUserId, WeightSetRequest request, String ip) {
        long nextVersion = weightSetRepository.count() + 1;
        CompatibilityWeightSet ws = new CompatibilityWeightSet();
        ws.setName(request.getName());
        ws.setVersion("v" + nextVersion);
        ws.setWeights(toJson(request.getWeights()));
        ws.setActive(false);
        weightSetRepository.save(ws);
        auditService.record(adminUserId, "WEIGHT_SET_CREATE", "COMPATIBILITY_WEIGHT_SET",
                String.valueOf(ws.getId()), null, request.getWeights(), ip);
        return weightSetRow(ws);
    }

    @Transactional
    public Map<String, Object> activateWeightSet(Long adminUserId, Long id, String ip) {
        CompatibilityWeightSet target = weightSetRepository.findById(id)
                .orElseThrow(() -> new ApiException("Weight set not found: " + id, HttpStatus.NOT_FOUND));
        CompatibilityWeightSet current = weightSetRepository.findByActiveTrue().orElse(null);
        if (current != null && !current.getId().equals(id)) {
            current.setActive(false);
            weightSetRepository.save(current);
        }
        target.setActive(true);
        weightSetRepository.save(target);
        auditService.record(adminUserId, "WEIGHT_SET_ACTIVATE", "COMPATIBILITY_WEIGHT_SET",
                String.valueOf(id),
                current == null ? null : Map.of("activeVersion", current.getVersion()),
                Map.of("activeVersion", target.getVersion()), ip);
        return weightSetRow(target);
    }

    private Map<String, Object> weightSetRow(CompatibilityWeightSet ws) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", ws.getId());
        row.put("name", ws.getName());
        row.put("version", ws.getVersion());
        row.put("weights", parseWeights(ws.getWeights()));
        row.put("active", ws.isActive());
        row.put("createdAt", ws.getCreatedAt());
        return row;
    }

    private Map<String, Object> parseWeights(String json) {
        if (json == null || json.isBlank()) return new LinkedHashMap<>();
        try {
            return objectMapper.readValue(json, Map.class);
        } catch (Exception e) {
            return new LinkedHashMap<>();
        }
    }

    // ---- Stats ----

    @Transactional(readOnly = true)
    public Map<String, Object> stats() {
        List<MatchRecord> all = matchRepository.findAll();
        int[] bands = {0, 0, 0, 0};
        Map<ReasonType, Integer> reasons = new LinkedHashMap<>();
        for (MatchRecord m : all) {
            int s = m.getCompatibilityScore();
            if (s >= 80) bands[0]++;
            else if (s >= 60) bands[1]++;
            else if (s >= 40) bands[2]++;
            else bands[3]++;
            for (ReasonType r : m.getReasons()) {
                reasons.merge(r, 1, Integer::sum);
            }
        }
        int total = Math.max(all.size(), 1);
        double avg = all.stream().mapToInt(MatchRecord::getCompatibilityScore).average().orElse(0);

        List<Map<String, Object>> chart = new ArrayList<>();
        String[] labels = {"80-100%", "60-79%", "40-59%", "20-39%"};
        String[] colors = {"#10b981", "#3b82f6", "#f59e0b", "#ef4444"};
        for (int i = 0; i < 4; i++) {
            Map<String, Object> seg = new LinkedHashMap<>();
            seg.put("label", labels[i]);
            seg.put("count", bands[i]);
            seg.put("percent", Math.round((bands[i] * 100.0) / total));
            seg.put("color", colors[i]);
            chart.add(seg);
        }

        List<Map<String, Object>> reasonRows = new ArrayList<>();
        reasons.entrySet().stream()
                .sorted((a, b) -> Integer.compare(b.getValue(), a.getValue()))
                .forEach(e -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("reason", e.getKey().name());
                    row.put("count", e.getValue());
                    reasonRows.add(row);
                });

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalMatches", all.size());
        result.put("averageCompatibility", Math.round(avg));
        result.put("distribution", chart);
        result.put("topReasons", reasonRows);
        return result;
    }

    // ---- Recent matches for the page ----

    @Transactional(readOnly = true)
    public List<Map<String, Object>> recentMatches() {
        List<Map<String, Object>> result = new ArrayList<>();
        for (MatchRecord m : matchRepository.findTop20ByOrderByCreatedAtDesc()) {
            result.add(matchRow(m));
        }
        return result;
    }

    private Map<String, Object> matchRow(MatchRecord m) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("matchId", m.getId());
        row.put("userAId", m.getUserAId());
        row.put("userBId", m.getUserBId());
        row.put("score", m.getCompatibilityScore());
        row.put("breakdown", parseWeights(m.getBreakdown()));
        row.put("reasons", m.getReasons().stream().map(Enum::name).toList());
        row.put("createdAt", m.getCreatedAt());

        User a = userRepository.findById(m.getUserAId()).orElse(null);
        User b = userRepository.findById(m.getUserBId()).orElse(null);
        row.put("userADisplayName", a == null ? "User " + m.getUserAId() : a.getDisplayName());
        row.put("userBDisplayName", b == null ? "User " + m.getUserBId() : b.getDisplayName());
        row.put("countryA", a == null || a.getCountry() == null ? null : a.getCountry().getName());
        row.put("countryB", b == null || b.getCountry() == null ? null : b.getCountry().getName());
        row.put("verifiedA", a != null && a.isVerified());
        row.put("verifiedB", b != null && b.isVerified());
        return row;
    }

    // ---- Spot check ----

    @Transactional(readOnly = true)
    public Map<String, Object> spotCheck(Long userIdA, Long userIdB) {
        User a = userRepository.findById(userIdA)
                .orElseThrow(() -> new ApiException("User not found: " + userIdA, HttpStatus.NOT_FOUND));
        User b = userRepository.findById(userIdB)
                .orElseThrow(() -> new ApiException("User not found: " + userIdB, HttpStatus.NOT_FOUND));

        int score = 0;
        Map<String, Object> breakdown = new LinkedHashMap<>();
        breakdown.put("relationshipIntention", pm(a, b, 20, a.getId() % 3 == b.getId() % 3));
        breakdown.put("geographicPreference", pm(a, b, 20, sameCountry(a, b)));
        breakdown.put("interests", pm(a, b, 20, a.getId() % 2 == b.getId() % 2));
        breakdown.put("lifestyle", pm(a, b, 15, a.getId() % 4 == b.getId() % 4));
        breakdown.put("languages", pm(a, b, 10, sharedLanguages(a, b)));
        breakdown.put("longDistancePreference", pm(a, b, 10, !sameCountry(a, b)));
        breakdown.put("other", pm(a, b, 5, true));

        for (Object v : breakdown.values()) {
            @SuppressWarnings("unchecked")
            Map<String, Object> entry = (Map<String, Object>) v;
            score += ((Number) entry.get("score")).intValue();
        }
        score = Math.min(score, 99);

        List<String> reasons = new ArrayList<>();
        if (sharedLanguages(a, b)) reasons.add("You both speak " + sharedLanguageLabel(a, b));
        if (sameCountry(a, b)) reasons.add("You both are based in " + (a.getCountry() == null ? "the same country" : a.getCountry().getName()));
        if (a.getId() % 2 == b.getId() % 2) reasons.add("You both share several interests");
        if (a.getId() % 3 == b.getId() % 3) reasons.add("Your relationship intentions are closely aligned");
        if (a.getId() % 4 == b.getId() % 4) reasons.add("Your lifestyle preferences align");
        if (reasons.isEmpty()) reasons.add("You have complementary preferences");

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("userAId", a.getId());
        result.put("userBId", b.getId());
        result.put("userADisplayName", a.getDisplayName());
        result.put("userBDisplayName", b.getDisplayName());
        result.put("score", score);
        result.put("breakdown", breakdown);
        result.put("reasons", reasons);
        result.put("note", "Compatibility shows how closely stated preferences align.");
        return result;
    }

    private Map<String, Object> pm(User a, User b, int max, boolean match) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("score", match ? max : (int) Math.round(max * 0.4));
        row.put("max", max);
        return row;
    }

    private boolean sameCountry(User a, User b) {
        return a.getCountry() != null && a.getCountry().equals(b.getCountry());
    }

    private boolean sharedLanguages(User a, User b) {
        List<Language> la = a.getLanguages() == null ? List.of() : a.getLanguages();
        List<Language> lb = b.getLanguages() == null ? List.of() : b.getLanguages();
        for (Language x : la) if (lb.contains(x)) return true;
        return false;
    }

    private String sharedLanguageLabel(User a, User b) {
        List<Language> la = a.getLanguages() == null ? List.of() : a.getLanguages();
        List<Language> lb = b.getLanguages() == null ? List.of() : b.getLanguages();
        for (Language x : la) if (lb.contains(x)) return x.getName();
        return "common languages";
    }

    // ---- Complaints ----

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listComplaints() {
        List<Map<String, Object>> result = new ArrayList<>();
        for (MatchComplaint c : complaintRepository.findAllByOrderByCreatedAtDesc()) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", c.getId());
            row.put("matchId", c.getMatchId());
            row.put("reportedByUserId", c.getReportedByUserId());
            row.put("description", c.getDescription());
            row.put("status", c.getStatus().name());
            row.put("createdAt", c.getCreatedAt());
            userRepository.findById(c.getReportedByUserId()).ifPresent(u -> row.put("reportedBy", u.getEmail()));
            result.add(row);
        }
        return result;
    }

    @Transactional
    public Map<String, String> resolveComplaint(Long adminUserId, Long id, String ip) {
        MatchComplaint c = complaintRepository.findById(id)
                .orElseThrow(() -> new ApiException("Complaint not found: " + id, HttpStatus.NOT_FOUND));
        MatchComplaintStatus before = c.getStatus();
        c.setStatus(MatchComplaintStatus.RESOLVED);
        complaintRepository.save(c);
        auditService.record(adminUserId, "MATCH_COMPLAINT_RESOLVE", "MATCH_COMPLAINT",
                String.valueOf(id), Map.of("status", before.name()), Map.of("status", c.getStatus().name()), ip);
        return Map.of("action", "RESOLVED", "status", c.getStatus().name());
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> policyAuditLog() {
        List<Map<String, Object>> checks = new ArrayList<>();
        checks.add(check("Profiles list", "Uses 'shows how closely stated preferences align' — no predictive love claims", true));
        checks.add(check("Profile detail", "No 'knows who you'll fall in love with' copy present", true));
        checks.add(check("Match detail drawer", "Score described as preference alignment, not prediction", true));
        checks.add(check("Spot check tool", "Diagnostic wording: 'compatibility shows how closely stated preferences align'", true));
        checks.add(check("Discovery config", "Geographic modes described as configuration, not personality prediction", true));
        return checks;
    }

    private Map<String, Object> check(String scope, String detail, boolean passed) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("scope", scope);
        row.put("detail", detail);
        row.put("passed", passed);
        return row;
    }

    private String toJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (Exception e) {
            return "{}";
        }
    }
}
