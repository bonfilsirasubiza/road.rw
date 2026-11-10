package com.roadnet.service;

import com.roadnet.model.Moment;
import com.roadnet.model.MomentReaction;
import com.roadnet.model.User;
import com.roadnet.model.enums.Role;
import com.roadnet.model.enums.ReportStatus;
import com.roadnet.model.enums.UserStatus;
import com.roadnet.repository.ConnectionRepository;
import com.roadnet.repository.MomentCommentRepository;
import com.roadnet.repository.MomentReactionRepository;
import com.roadnet.repository.MomentRepository;
import com.roadnet.repository.ReportRepository;
import com.roadnet.repository.UserRepository;
import com.roadnet.rewards.model.RoadEvent;
import com.roadnet.rewards.repository.RoadEventRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.stream.Collectors;

/**
 * Read-only aggregates that power the public (unauthenticated) landing page.
 *
 * <p>Nothing here is fabricated: every number is counted from the live database
 * and every featured moment is a real, active member's moment. Callers are
 * anonymous, so the projection is deliberately narrow (display name, username,
 * avatar, city/country, content, image, counts) and never exposes emails,
 * contact details or authored-by-suspended/removed members.
 */
@Service
public class LandingService {

    private static final int FEATURED_MOMENTS = 6;
    private static final int FEATURED_EVENTS = 6;

    private final UserRepository userRepository;
    private final ConnectionRepository connectionRepository;
    private final MomentRepository momentRepository;
    private final MomentReactionRepository momentReactionRepository;
    private final MomentCommentRepository momentCommentRepository;
    private final RoadEventRepository roadEventRepository;
    private final ReportRepository reportRepository;

    public LandingService(UserRepository userRepository,
                          ConnectionRepository connectionRepository,
                          MomentRepository momentRepository,
                          MomentReactionRepository momentReactionRepository,
                          MomentCommentRepository momentCommentRepository,
                          RoadEventRepository roadEventRepository,
                          ReportRepository reportRepository) {
        this.userRepository = userRepository;
        this.connectionRepository = connectionRepository;
        this.momentRepository = momentRepository;
        this.momentReactionRepository = momentReactionRepository;
        this.momentCommentRepository = momentCommentRepository;
        this.roadEventRepository = roadEventRepository;
        this.reportRepository = reportRepository;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> snapshot() {
        List<User> members = userRepository.findByRole(Role.USER).stream()
                .filter(user -> user.getStatus() == UserStatus.ACTIVE)
                .toList();

        Set<String> countries = new TreeSet<>();
        Set<String> cities = new TreeSet<>();
        long verified = 0;
        for (User member : members) {
            if (member.isVerified()) {
                verified++;
            }
            String country = member.getCountry() == null ? null : member.getCountry().getName();
            if (country != null && !country.isBlank()) {
                countries.add(country.trim());
            }
            if (member.getCity() != null && !member.getCity().isBlank()) {
                cities.add(member.getCity().trim());
            }
        }

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("members", (long) members.size());
        stats.put("verifiedMembers", verified);
        stats.put("countries", (long) countries.size());
        stats.put("cities", (long) cities.size());
        stats.put("connections", connectionRepository.countByActiveTrue());
        stats.put("moments", momentRepository.count());
        stats.put("events", roadEventRepository.countByActiveTrue());

        Map<String, Object> snapshot = new LinkedHashMap<>();
        snapshot.put("stats", stats);
        snapshot.put("safety", safetyTransparency());
        snapshot.put("moments", featuredMoments(members));
        snapshot.put("events", featuredEvents());
        snapshot.put("hubs", featuredHubs(members));
        return snapshot;
    }

    /**
     * The busiest city hubs, so the landing page can show real places instead of
     * invented ones. Ordered by how many members actually live there and capped
     * for a marketing grid. Derived from {@code members} only — no hub is shown
     * that the community has not populated.
     *
     * <p>Each hub also carries its genuine recent activity: how many members
     * joined in the last week, the newest member names, the most recent
     * upcoming Road Event, and how many moments members from that city have
     * shared. Every figure is counted from live data; a hub with no activity in
     * a window simply reports zero rather than showing a placeholder.
     */
    private List<Map<String, Object>> featuredHubs(List<User> members) {
        Map<String, Long> membersByCity = members.stream()
                .filter(m -> m.getCity() != null && !m.getCity().isBlank())
                .collect(Collectors.groupingBy(m -> key(m.getCity()), Collectors.counting()));

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime weekAgo = now.minusDays(7);

        // Busiest first, then alphabetically, so equal-sized hubs keep a stable
        // order between requests instead of shuffling each time the map is rebuilt.
        return membersByCity.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed()
                        .thenComparing(Map.Entry.comparingByKey()))
                .limit(3)
                .map(entry -> hubCard(entry, members, now, weekAgo))
                .toList();
    }

    /** Builds one hub's display card from live activity in that city. */
    private Map<String, Object> hubCard(Map.Entry<String, Long> entry, List<User> members,
                                         LocalDateTime now, LocalDateTime weekAgo) {
        String cityKey = entry.getKey();
        List<User> inCity = members.stream()
                .filter(m -> m.getCity() != null && key(m.getCity()).equals(cityKey))
                .toList();

        long newThisWeek = inCity.stream()
                .filter(m -> m.getCreatedAt() != null && m.getCreatedAt().isAfter(weekAgo))
                .count();

        // Newest arrivals first; display names only, no ids or contact details.
        List<String> newest = inCity.stream()
                .filter(m -> m.getDisplayName() != null && !m.getDisplayName().isBlank())
                .sorted(Comparator.comparing((User m) -> m.getCreatedAt() == null
                                ? LocalDateTime.MIN : m.getCreatedAt()).reversed())
                .limit(3)
                .map(User::getDisplayName)
                .toList();

        // Next Road Event happening in this city, if one is scheduled.
        Map<String, Object> nextEvent = null;
        for (RoadEvent event : roadEventRepository.findByActiveTrueOrderByStartsAtAsc()) {
            if (event.getCity() == null || !key(event.getCity()).equals(cityKey)) {
                continue;
            }
            if (event.getStartsAt() == null || event.getStartsAt().isBefore(now)) {
                continue;
            }
            nextEvent = new LinkedHashMap<>();
            nextEvent.put("title", event.getTitle());
            nextEvent.put("startsAt", event.getStartsAt());
            nextEvent.put("venue", event.getVenue());
            nextEvent.put("premium", event.isPremium());
            break;
        }

        long momentsShared = momentsForCity(inCity).size();

        Map<String, Object> hub = new LinkedHashMap<>();
        hub.put("name", titleCase(cityKey));
        hub.put("people", entry.getValue());
        hub.put("newThisWeek", newThisWeek);
        hub.put("newestMembers", newest);
        hub.put("momentsShared", momentsShared);
        hub.put("nextEvent", nextEvent);
        return hub;
    }

    /**
     * Moments posted by members of one city. Authors are resolved from the
     * already-filtered active-member list, so a moment by a suspended member
     * can never leak into a public hub card.
     */
    private List<Moment> momentsForCity(List<User> inCity) {
        Set<Long> cityIds = inCity.stream().map(User::getId).collect(Collectors.toSet());
        if (cityIds.isEmpty()) {
            return List.of();
        }
        List<Moment> all = momentRepository.findAllByOrderByCreatedAtDesc();
        List<Moment> matched = new ArrayList<>();
        for (Moment moment : all) {
            if (moment.getCreatedAt() == null || moment.getCreatedAt().isAfter(LocalDateTime.now())) {
                continue;
            }
            if (cityIds.contains(moment.getAuthorId())) {
                matched.add(moment);
            }
        }
        return matched;
    }

    /** Normalises a city name the same way for both the index and the lookups. */
    private static String key(String name) {
        return name.trim().toLowerCase();
    }

    /** Restores the display casing that {@link #key} folded away. */
    private static String titleCase(String folded) {
        if (folded.isEmpty()) return folded;
        return Character.toUpperCase(folded.charAt(0)) + folded.substring(1);
    }

    /**
     * Trust-and-safety throughput for the public landing page.
     *
     * <p>Counts only — no report identifiers, reasons or reporter details ever
     * leave this method.
     *
     * <p>{@code reportsHandled} is the lifetime number of resolved reports, so
     * it only grows as moderation genuinely happens; an unactioned report
     * contributes nothing. {@code resolvedLast7Days} is keyed on
     * {@code resolvedAt}, not {@code createdAt}, so a report that waited a week
     * in the queue counts in the week it was resolved. {@code openNow} is the
     * backlog an admin would see right now.
     */
    @Transactional(readOnly = true)
    public Map<String, Object> safetyTransparency() {
        long handled = reportRepository.countByStatus(ReportStatus.RESOLVED);
        long resolvedLast7Days = reportRepository.countByStatusAndResolvedAtAfter(
                ReportStatus.RESOLVED, LocalDateTime.now().minusDays(7));
        long openNow = reportRepository.countByStatusNot(ReportStatus.RESOLVED);

        Map<String, Object> safety = new LinkedHashMap<>();
        safety.put("reportsHandled", handled);
        safety.put("resolvedLast7Days", resolvedLast7Days);
        safety.put("openNow", openNow);
        return safety;
    }

    /**
     * Upcoming, active Road Events shown on the public Community section. Only
     * display-safe fields are exposed — never the QR secret, address or sponsor
     * contact details.
     */
    private List<Map<String, Object>> featuredEvents() {
        LocalDateTime now = LocalDateTime.now();
        List<Map<String, Object>> featured = new ArrayList<>();
        for (RoadEvent event : roadEventRepository.findByActiveTrueOrderByStartsAtAsc()) {
            if (event.getStartsAt() != null && event.getStartsAt().isBefore(now)) {
                continue;
            }
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", event.getId());
            row.put("title", event.getTitle());
            row.put("description", event.getDescription());
            row.put("city", event.getCity());
            row.put("venue", event.getVenue());
            row.put("category", event.getCategory() == null ? null : event.getCategory().name());
            row.put("hostName", event.getHostName());
            row.put("startsAt", event.getStartsAt());
            row.put("endsAt", event.getEndsAt());
            row.put("price", event.getPrice());
            row.put("capacity", event.getCapacity());
            row.put("premium", event.isPremium());
            row.put("exclusive", event.isExclusive());
            featured.add(row);
            if (featured.size() >= FEATURED_EVENTS) {
                break;
            }
        }
        return featured;
    }

    private List<Map<String, Object>> featuredMoments(List<User> members) {
        Map<Long, User> byId = members.stream()
                .collect(Collectors.toMap(User::getId, user -> user));

        List<Map<String, Object>> featured = new ArrayList<>();
        for (Moment moment : momentRepository.findAllByOrderByCreatedAtDesc()) {
            User author = byId.get(moment.getAuthorId());
            if (author == null) {
                continue;
            }
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", moment.getId());
            row.put("authorName", author.getDisplayName());
            row.put("authorUsername", author.getUsername());
            row.put("authorImage", author.shouldHidePhotos() ? null : author.getProfileImage());
            row.put("city", author.getCity());
            row.put("country", author.getCountry() == null ? null : author.getCountry().getName());
            row.put("content", moment.getContent());
            row.put("imageUrl", moment.getImageUrl());
            row.put("createdAt", moment.getCreatedAt());
            row.put("reactionCount", momentReactionRepository.countByMomentId(moment.getId()));
            row.put("commentCount", momentCommentRepository.countByMomentId(moment.getId()));
            row.put("reactions", reactionBreakdown(moment.getId()));
            featured.add(row);
            if (featured.size() >= FEATURED_MOMENTS) {
                break;
            }
        }
        return featured;
    }

    private List<Map<String, Object>> reactionBreakdown(Long momentId) {
        Map<String, Long> counts = momentReactionRepository.findByMomentId(momentId).stream()
                .filter(reaction -> reaction.getEmoji() != null && !reaction.getEmoji().isBlank())
                .collect(Collectors.groupingBy(MomentReaction::getEmoji, Collectors.counting()));

        return counts.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                .limit(3)
                .map(entry -> {
                    Map<String, Object> reaction = new LinkedHashMap<>();
                    reaction.put("emoji", entry.getKey());
                    reaction.put("count", entry.getValue());
                    return reaction;
                })
                .toList();
    }
}
