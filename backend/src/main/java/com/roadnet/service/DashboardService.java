package com.roadnet.service;

import com.roadnet.dto.DashboardSummary;
import com.roadnet.model.User;
import com.roadnet.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.LongStream;

@Service
public class DashboardService {

    private final UserRepository userRepository;

    public DashboardService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public DashboardSummary getSummary() {
        List<User> allUsers = userRepository.findAll();
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime sevenDaysAgo = now.minusDays(7);
        LocalDateTime fourteenDaysAgo = now.minusDays(14);
        LocalDateTime thirtyDaysAgo = now.minusDays(30);

        long total = allUsers.size();
        long verified = allUsers.stream().filter(User::isVerified).count();
        long unverified = total - verified;
        double verificationRate = total > 0 ? Math.round((verified * 100.0 / total) * 100.0) / 100.0 : 0;

        long newLast7 = allUsers.stream()
                .filter(u -> u.getCreatedAt() != null && u.getCreatedAt().isAfter(sevenDaysAgo))
                .count();
        long newLast30 = allUsers.stream()
                .filter(u -> u.getCreatedAt() != null && u.getCreatedAt().isAfter(thirtyDaysAgo))
                .count();
        long newPrev7 = allUsers.stream()
                .filter(u -> u.getCreatedAt() != null
                        && u.getCreatedAt().isAfter(fourteenDaysAgo)
                        && u.getCreatedAt().isBefore(sevenDaysAgo))
                .count();

        double growthRate = 0;
        if (newPrev7 > 0) {
            growthRate = Math.round(((newLast7 - newPrev7) * 100.0 / newPrev7) * 100.0) / 100.0;
        } else if (newLast7 > 0) {
            growthRate = 100.0;
        }

        Map<String, Long> byCountry = allUsers.stream()
                .filter(u -> u.getCountry() != null && u.getCountry().getName() != null)
                .collect(Collectors.groupingBy(u -> u.getCountry().getName(), Collectors.counting()))
                .entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                .collect(Collectors.toMap(Map.Entry::getKey, Map.Entry::getValue,
                        (a, b) -> a, LinkedHashMap::new));

        Map<String, Long> byRole = allUsers.stream()
                .filter(u -> u.getRole() != null)
                .collect(Collectors.groupingBy(u -> u.getRole().name(), Collectors.counting()))
                .entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                .collect(Collectors.toMap(Map.Entry::getKey, Map.Entry::getValue,
                        (a, b) -> a, LinkedHashMap::new));

        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("yyyy-MM-dd");
        Map<String, Long> dailyCounts = allUsers.stream()
                .filter(u -> u.getCreatedAt() != null && u.getCreatedAt().isAfter(thirtyDaysAgo))
                .collect(Collectors.groupingBy(
                        u -> u.getCreatedAt().toLocalDate().format(fmt),
                        Collectors.counting()));

        List<DashboardSummary.DailyCount> trend = LongStream.rangeClosed(0, 29)
                .mapToObj(i -> now.toLocalDate().minusDays(29 - i))
                .map(d -> d.format(fmt))
                .map(dateStr -> new DashboardSummary.DailyCount(dateStr,
                        dailyCounts.getOrDefault(dateStr, 0L)))
                .collect(Collectors.toList());

        DashboardSummary summary = new DashboardSummary();
        summary.setTotalUsers(total);
        summary.setVerifiedUsers(verified);
        summary.setUnverifiedUsers(unverified);
        summary.setVerificationRate(verificationRate);
        summary.setNewUsersLast7Days(newLast7);
        summary.setNewUsersLast30Days(newLast30);
        summary.setNewUsersPrev7Days(newPrev7);
        summary.setUserGrowthRate(growthRate);
        summary.setUsersByCountry(byCountry);
        summary.setUsersByRole(byRole);
        summary.setUserTrendLast30Days(trend);
        return summary;
    }
}
