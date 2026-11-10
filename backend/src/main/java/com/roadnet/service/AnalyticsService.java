package com.roadnet.service;

import com.roadnet.model.Connection;
import com.roadnet.model.IntroductionRequest;
import com.roadnet.model.MatchRecord;
import com.roadnet.model.Profile;
import com.roadnet.model.ScheduledReport;
import com.roadnet.model.SubscriptionPlan;
import com.roadnet.model.Transaction;
import com.roadnet.model.User;
import com.roadnet.model.UserSubscription;
import com.roadnet.model.enums.ReasonType;
import com.roadnet.model.enums.RequestStatus;
import com.roadnet.model.enums.TransactionStatus;
import com.roadnet.model.enums.TransactionType;
import com.roadnet.model.enums.UserSubscriptionStatus;
import com.roadnet.model.provider.Booking;
import com.roadnet.model.provider.BookingStatus;
import com.roadnet.model.provider.Listing;
import com.roadnet.model.provider.ListingStatus;
import com.roadnet.model.provider.ReportStatus;
import com.roadnet.model.provider.SafetyReport;
import com.roadnet.repository.ConnectionRepository;
import com.roadnet.repository.IntroductionRequestRepository;
import com.roadnet.repository.MatchRecordRepository;
import com.roadnet.repository.ProfileRepository;
import com.roadnet.repository.ScheduledReportRepository;
import com.roadnet.repository.SubscriptionPlanRepository;
import com.roadnet.repository.TransactionRepository;
import com.roadnet.repository.UserRepository;
import com.roadnet.repository.UserSubscriptionRepository;
import com.roadnet.repository.provider.BookingRepository;
import com.roadnet.repository.provider.ListingRepository;
import com.roadnet.repository.provider.SafetyReportRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.LongStream;

@Service
public class AnalyticsService {

    private final UserRepository userRepository;
    private final ProfileRepository profileRepository;
    private final MatchRecordRepository matchRepository;
    private final IntroductionRequestRepository introductionRepository;
    private final ConnectionRepository connectionRepository;
    private final ScheduledReportRepository scheduledReportRepository;
    private final ListingRepository listingRepository;
    private final BookingRepository bookingRepository;
    private final SafetyReportRepository safetyReportRepository;
    private final TransactionRepository transactionRepository;
    private final UserSubscriptionRepository userSubscriptionRepository;
    private final SubscriptionPlanRepository subscriptionPlanRepository;

    public AnalyticsService(UserRepository userRepository,
                            ProfileRepository profileRepository,
                            MatchRecordRepository matchRepository,
                            IntroductionRequestRepository introductionRepository,
                            ConnectionRepository connectionRepository,
                            ScheduledReportRepository scheduledReportRepository,
                            ListingRepository listingRepository,
                            BookingRepository bookingRepository,
                            SafetyReportRepository safetyReportRepository,
                            TransactionRepository transactionRepository,
                            UserSubscriptionRepository userSubscriptionRepository,
                            SubscriptionPlanRepository subscriptionPlanRepository) {
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.matchRepository = matchRepository;
        this.introductionRepository = introductionRepository;
        this.connectionRepository = connectionRepository;
        this.scheduledReportRepository = scheduledReportRepository;
        this.listingRepository = listingRepository;
        this.bookingRepository = bookingRepository;
        this.safetyReportRepository = safetyReportRepository;
        this.transactionRepository = transactionRepository;
        this.userSubscriptionRepository = userSubscriptionRepository;
        this.subscriptionPlanRepository = subscriptionPlanRepository;
    }

    // ------------------------------------------------------------------
    // User growth
    // ------------------------------------------------------------------

    @Transactional(readOnly = true)
    public Map<String, Object> userGrowth(String groupBy, String range) {
        String gb = groupBy == null || groupBy.isBlank() ? "accountType" : groupBy;
        String rg = range == null || range.isBlank() ? "30d" : range;

        int days = rangeDays(rg);
        LocalDateTime since = LocalDateTime.now().minusDays(days);
        List<User> users = userRepository.findAll().stream()
                .filter(u -> u.getCreatedAt() != null && u.getCreatedAt().isAfter(since))
                .toList();

        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("yyyy-MM-dd");
        Map<String, Long> daily = users.stream()
                .collect(Collectors.groupingBy(u -> u.getCreatedAt().toLocalDate().format(fmt), Collectors.counting()));

        List<Map<String, Object>> trend = LongStream.rangeClosed(0, days - 1)
                .mapToObj(i -> LocalDate.now().minusDays(days - 1 - i))
                .map(d -> d.format(fmt))
                .map(dateStr -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("label", dateStr);
                    row.put("value", daily.getOrDefault(dateStr, 0L));
                    return row;
                })
                .collect(Collectors.toList());

        // groupBy segmentation: country | accountType
        Map<String, Long> segments = new LinkedHashMap<>();
        if ("country".equalsIgnoreCase(gb)) {
            users.stream()
                    .filter(u -> u.getCountry() != null && u.getCountry().getName() != null)
                    .collect(Collectors.groupingBy(u -> u.getCountry().getName(), Collectors.counting()))
                    .entrySet().stream()
                    .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                    .forEach(e -> segments.put(e.getKey(), e.getValue()));
        } else {
            users.stream()
                    .collect(Collectors.groupingBy(u -> u.getAccountType().name(), Collectors.counting()))
                    .entrySet().stream()
                    .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                    .forEach(e -> segments.put(e.getKey(), e.getValue()));
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("groupBy", gb);
        result.put("range", rg);
        result.put("totalNewUsers", users.size());
        result.put("trend", trend);
        result.put("segments", segments);
        return result;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> geoDistribution() {
        Map<String, Long> byCountry = userRepository.findAll().stream()
                .filter(u -> u.getCountry() != null && u.getCountry().getName() != null)
                .collect(Collectors.groupingBy(u -> u.getCountry().getName(), Collectors.counting()))
                .entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                .collect(Collectors.toMap(Map.Entry::getKey, Map.Entry::getValue, (a, b) -> a, LinkedHashMap::new));

        long total = byCountry.values().stream().mapToLong(Long::longValue).sum();

        List<Map<String, Object>> rows = new ArrayList<>();
        byCountry.forEach((c, v) -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("country", c);
            row.put("users", v);
            row.put("percent", total > 0 ? Math.round(v * 100.0 / total) : 0);
            rows.add(row);
        });

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalGeoTagged", total);
        result.put("byCountry", rows);
        return result;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> matchingAnalytics() {
        List<MatchRecord> all = matchRepository.findAll();

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalMatches", all.size());
        result.put("averageCompatibility", all.isEmpty() ? 0 : Math.round(all.stream().mapToInt(MatchRecord::getCompatibilityScore).average().orElse(0)));

        // Top match reasons from real data
        Map<ReasonType, Integer> reasons = new LinkedHashMap<>();
        for (MatchRecord m : all) {
            for (ReasonType r : m.getReasons()) {
                reasons.merge(r, 1, Integer::sum);
            }
        }
        List<Map<String, Object>> topReasons = reasons.entrySet().stream()
                .sorted((a, b) -> Integer.compare(b.getValue(), a.getValue()))
                .limit(10)
                .map(e -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("reason", humanize(e.getKey().name()));
                    row.put("count", e.getValue());
                    return row;
                })
                .collect(Collectors.toList());
        result.put("topReasons", topReasons);

        // Common match reasons aggregate
        Map<String, Object> common = new LinkedHashMap<>();
        common.put("title", "Common match reasons");
        common.put("description", "Based on real compatibility records across the platform");
        result.put("commonReasons", common);

        // Score bands (donut)
        int[] bands = {0, 0, 0, 0};
        for (MatchRecord m : all) {
            int s = m.getCompatibilityScore();
            if (s >= 80) bands[0]++;
            else if (s >= 60) bands[1]++;
            else if (s >= 40) bands[2]++;
            else bands[3]++;
        }
        String[] labels = {"80–100", "60–79", "40–59", "0–39"};
        String[] colors = {"#22C55E", "#E84A3D", "#F59E0B", "#B0271D"};
        List<Map<String, Object>> dist = new ArrayList<>();
        for (int i = 0; i < 4; i++) {
            Map<String, Object> seg = new LinkedHashMap<>();
            seg.put("label", labels[i]);
            seg.put("value", bands[i]);
            seg.put("color", colors[i]);
            dist.add(seg);
        }
        result.put("scoreDistribution", dist);
        return result;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> connectionFunnel() {
        List<MatchRecord> matches = matchRepository.findAll();
        List<IntroductionRequest> intros = introductionRepository.findAll();
        List<Connection> connections = connectionRepository.findAll();

        long discover = matches.size();
        long introduced = intros.size();
        long accepted = intros.stream().filter(i -> i.getStatus() == RequestStatus.ACCEPTED).count();
        long connected = connections.stream().filter(Connection::isActive).count();

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("discover", discover);
        result.put("introduced", introduced);
        result.put("accepted", accepted);
        result.put("connected", connected);
        result.put("stages", List.of(
                funnelStage("Discover", discover),
                funnelStage("Introduction", introduced),
                funnelStage("Acceptance", accepted),
                funnelStage("Connection", connected)));
        return result;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> marketplaceAnalytics() {
        List<Listing> listings = listingRepository.findAll();
        List<Booking> bookings = bookingRepository.findAll();

        long totalListings = listings.size();
        long live = listings.stream().filter(l -> l.getStatus() == ListingStatus.LIVE).count();
        long pending = listings.stream().filter(l -> l.getStatus() == ListingStatus.PENDING_APPROVAL).count();
        long rejected = listings.stream().filter(l -> l.getStatus() == ListingStatus.REJECTED).count();

        Map<com.roadnet.model.provider.ServiceCategory, Long> byCat = listings.stream()
                .filter(l -> l.getCategory() != null)
                .collect(Collectors.groupingBy(Listing::getCategory, Collectors.counting()));
        List<Map<String, Object>> topCategories = byCat.entrySet().stream()
                .sorted(Map.Entry.<com.roadnet.model.provider.ServiceCategory, Long>comparingByValue().reversed())
                .limit(5)
                .map(e -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("name", humanize(e.getKey().name()));
                    row.put("count", e.getValue());
                    return row;
                })
                .collect(Collectors.toList());

        long totalBookings = bookings.size();
        long completed = bookings.stream().filter(b -> b.getStatus() == BookingStatus.COMPLETED).count();
        long cancelled = bookings.stream().filter(b -> b.getStatus() == BookingStatus.CANCELLED).count();
        long completionRate = totalBookings > 0 ? Math.round(completed * 100.0 / totalBookings) : 0;
        long cancellationRate = totalBookings > 0 ? Math.round(cancelled * 100.0 / totalBookings) : 0;

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalListings", totalListings);
        result.put("liveListings", live);
        result.put("pendingListings", pending);
        result.put("rejectedListings", rejected);
        result.put("topCategories", topCategories);
        result.put("bookingCompletionRate", completionRate);
        result.put("bookingCancellationRate", cancellationRate);
        return result;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> revenueAnalytics() {
        Map<Long, SubscriptionPlan> plansById = subscriptionPlanRepository.findAll().stream()
                .collect(Collectors.toMap(SubscriptionPlan::getId, p -> p, (a, b) -> a));

        List<Transaction> revenueTx = transactionRepository.findAll().stream()
                .filter(t -> t.getStatus() == TransactionStatus.COMPLETED)
                .filter(t -> t.getType() == TransactionType.SUBSCRIPTION
                        || t.getType() == TransactionType.BOOKING_PAYMENT)
                .toList();

        double totalRevenue = revenueTx.stream().mapToDouble(t -> t.getAmount().doubleValue()).sum();

        List<UserSubscription> activeSubs = userSubscriptionRepository.findAll().stream()
                .filter(s -> s.getStatus() == UserSubscriptionStatus.ACTIVE)
                .toList();

        double mrr = activeSubs.stream()
                .mapToDouble(s -> {
                    SubscriptionPlan plan = plansById.get(s.getPlanId());
                    return plan != null && plan.getPrice() != null ? plan.getPrice() : 0.0;
                })
                .sum();
        double arr = mrr * 12;

        Map<String, Double> byPlanMrr = new LinkedHashMap<>();
        Map<String, Long> byPlanCount = new LinkedHashMap<>();
        for (UserSubscription s : activeSubs) {
            SubscriptionPlan plan = plansById.get(s.getPlanId());
            String name = plan != null ? plan.getName() : "UNKNOWN";
            byPlanMrr.merge(name, plan != null && plan.getPrice() != null ? plan.getPrice() : 0.0, Double::sum);
            byPlanCount.merge(name, 1L, Long::sum);
        }
        List<Map<String, Object>> byPlan = byPlanMrr.entrySet().stream()
                .map(e -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("plan", e.getKey());
                    row.put("subscribers", byPlanCount.getOrDefault(e.getKey(), 0L));
                    row.put("mrr", e.getValue());
                    return row;
                })
                .collect(Collectors.toList());

        DateTimeFormatter monthFmt = DateTimeFormatter.ofPattern("yyyy-MM");
        Map<String, Double> monthly = revenueTx.stream()
                .filter(t -> t.getCreatedAt() != null)
                .collect(Collectors.groupingBy(t -> t.getCreatedAt().format(monthFmt),
                        Collectors.summingDouble(t -> t.getAmount().doubleValue())));
        List<Map<String, Object>> trend = new ArrayList<>();
        YearMonth start = YearMonth.now().minusMonths(11);
        for (int i = 0; i < 12; i++) {
            YearMonth m = start.plusMonths(i);
            String key = m.format(monthFmt);
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("month", key);
            row.put("revenue", monthly.getOrDefault(key, 0.0));
            trend.add(row);
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalRevenue", totalRevenue);
        result.put("mrr", mrr);
        result.put("arr", arr);
        result.put("monthlyRecurringRevenue", mrr);
        result.put("trend", trend);
        result.put("byPlan", byPlan);
        return result;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> safetyAnalytics() {
        List<SafetyReport> reports = safetyReportRepository.findAll();

        long open = reports.stream()
                .filter(r -> r.getStatus() == ReportStatus.OPEN || r.getStatus() == ReportStatus.UNDER_REVIEW)
                .count();
        long resolved = reports.stream()
                .filter(r -> r.getStatus() == ReportStatus.RESOLVED || r.getStatus() == ReportStatus.DISMISSED)
                .count();
        long openRate = reports.isEmpty() ? 0 : Math.round(open * 100.0 / reports.size());

        Map<com.roadnet.model.provider.ReportType, Long> byType = reports.stream()
                .filter(r -> r.getType() != null)
                .collect(Collectors.groupingBy(SafetyReport::getType, Collectors.counting()));
        List<Map<String, Object>> typeRows = byType.entrySet().stream()
                .sorted(Map.Entry.<com.roadnet.model.provider.ReportType, Long>comparingByValue().reversed())
                .map(e -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("type", humanize(e.getKey().name()));
                    row.put("count", e.getValue());
                    return row;
                })
                .collect(Collectors.toList());

        DateTimeFormatter dayFmt = DateTimeFormatter.ofPattern("yyyy-MM-dd");
        Map<String, Long> daily = reports.stream()
                .filter(r -> r.getCreatedAt() != null && r.getCreatedAt().isAfter(LocalDateTime.now().minusDays(30)))
                .collect(Collectors.groupingBy(r -> r.getCreatedAt().toLocalDate().format(dayFmt), Collectors.counting()));
        List<Map<String, Object>> trend = LongStream.rangeClosed(0, 29)
                .mapToObj(i -> LocalDate.now().minusDays(29 - i))
                .map(d -> d.format(dayFmt))
                .map(dateStr -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("label", dateStr);
                    row.put("value", daily.getOrDefault(dateStr, 0L));
                    return row;
                })
                .collect(Collectors.toList());

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("reportVolume", reports.size());
        result.put("openReports", open);
        result.put("resolvedReports", resolved);
        result.put("openRate", openRate);
        result.put("reportTypes", typeRows);
        result.put("trend", trend);
        return result;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> exportSummary(String type, String format) {
        String t = type == null || type.isBlank() ? "user-growth" : type;
        String f = format == null || format.isBlank() ? "csv" : format;
        String label = switch (t) {
            case "user-growth" -> "User Growth";
            case "matching" -> "Matching";
            case "geo" -> "Geo Distribution";
            case "marketplace" -> "Marketplace";
            case "revenue" -> "Revenue";
            case "safety" -> "Safety";
            default -> "Analytics";
        };

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("type", t);
        result.put("format", f.toUpperCase());
        result.put("label", label + " export");
        result.put("fileName", t + "-" + LocalDate.now() + "." + f.toLowerCase());
        result.put("generatedAt", LocalDateTime.now());
        result.put("rows", exportRowCount(t));
        result.put("message", "Export bundle ready for " + label + " (" + f.toUpperCase() + ").");
        return result;
    }

    private long exportRowCount(String type) {
        return switch (type) {
            case "matching" -> matchRepository.count();
            case "marketplace" -> listingRepository.count() + bookingRepository.count();
            case "revenue" -> transactionRepository.count();
            case "safety" -> safetyReportRepository.count();
            default -> userRepository.count();
        };
    }

    // ------------------------------------------------------------------
    // Scheduled reports
    // ------------------------------------------------------------------

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listScheduledReports() {
        List<Map<String, Object>> rows = new ArrayList<>();
        for (ScheduledReport r : scheduledReportRepository.findAllByOrderByCreatedAtDesc()) {
            rows.add(reportRow(r));
        }
        return rows;
    }

    @Transactional
    public Map<String, Object> createScheduledReport(Map<String, Object> payload, Long adminUserId, String ip) {
        ScheduledReport r = new ScheduledReport();
        applyPayload(r, payload);
        r = scheduledReportRepository.save(r);
        return reportRow(r);
    }

    @Transactional
    public void deleteScheduledReport(Long id) {
        scheduledReportRepository.deleteById(id);
    }

    private void applyPayload(ScheduledReport r, Map<String, Object> payload) {
        String type = String.valueOf(payload.getOrDefault("reportType", "USER_GROWTH"));
        String freq = String.valueOf(payload.getOrDefault("frequency", "WEEKLY"));
        String emails = String.valueOf(payload.getOrDefault("recipientEmails", ""));

        r.setReportType(ScheduledReport.ReportType.valueOf(type));
        r.setFrequency(ScheduledReport.Frequency.valueOf(freq));
        r.setRecipientEmails(emails);
    }

    private Map<String, Object> reportRow(ScheduledReport r) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", r.getId());
        row.put("reportType", r.getReportType().name());
        row.put("recipientEmails", r.getRecipientEmails());
        row.put("frequency", r.getFrequency().name());
        row.put("lastSentAt", r.getLastSentAt());
        row.put("createdAt", r.getCreatedAt());
        return row;
    }

    // ------------------------------------------------------------------
    // Helpers
    // ------------------------------------------------------------------

    private int rangeDays(String range) {
        return switch (range) {
            case "7d" -> 7;
            case "90d" -> 90;
            case "12m" -> 365;
            default -> 30;
        };
    }

    private Map<String, Object> funnelStage(String label, long value) {
        Map<String, Object> stage = new LinkedHashMap<>();
        stage.put("label", label);
        stage.put("value", value);
        return stage;
    }

    private String humanize(String value) {
        return value.replace('_', ' ').toLowerCase();
    }
}