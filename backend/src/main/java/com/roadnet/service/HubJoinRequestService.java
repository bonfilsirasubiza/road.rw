package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.HubJoinRequest;
import com.roadnet.model.User;
import com.roadnet.model.enums.HubJoinRequestStatus;
import com.roadnet.model.enums.NotificationType;
import com.roadnet.model.enums.Role;
import com.roadnet.repository.HubJoinRequestRepository;
import com.roadnet.repository.UserRepository;
import com.roadnet.service.NotificationService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

/**
 * Community (city hub) join requests and their Super Admin review.
 *
 * <p>Joining a hub is no longer instant. A member's "Join" click creates a
 * PENDING {@link HubJoinRequest}; only a SUPER_ADMIN approving it materialises
 * the real {@link HubMembership} (reusing the existing idempotent join). A
 * rejection records a reason. There is at most one request row per member per
 * hub, so re-requesting after a rejection resets that row back to PENDING
 * instead of stacking duplicates.
 */
@Service
public class HubJoinRequestService {

    private final HubJoinRequestRepository requests;
    private final HubMembershipService memberships;
    private final NotificationService notifications;
    private final UserRepository userRepository;

    public HubJoinRequestService(HubJoinRequestRepository requests,
                                 HubMembershipService memberships,
                                 NotificationService notifications,
                                 UserRepository userRepository) {
        this.requests = requests;
        this.memberships = memberships;
        this.notifications = notifications;
        this.userRepository = userRepository;
    }

    /** Member's "Join" click: create (or reuse) a pending request for the hub. */
    @Transactional
    public Map<String, Object> requestJoin(Long userId, String rawCity) {
        String city = memberships.canonical(rawCity);
        if (memberships.isMember(userId, city)) {
            throw new ApiException("You are already a member of " + city, HttpStatus.CONFLICT);
        }
        Optional<HubJoinRequest> existing = requests.findByUserIdAndCityIgnoreCase(userId, city);
        HubJoinRequest req;
        if (existing.isPresent()) {
            req = existing.get();
            if (req.getStatus() == HubJoinRequestStatus.PENDING) {
                notifySuperAdmins(req.getUserId(), req.getCity(), req.getId());
                return row(req); // already awaiting review
            }
            // APPROVED/REJECTED: reuse the single row, reset it to pending.
            req.setStatus(HubJoinRequestStatus.PENDING);
            req.setRequestedAt(LocalDateTime.now());
            req.setReviewedAt(null);
            req.setReviewedBy(null);
            req.setRejectReason(null);
        } else {
            req = new HubJoinRequest();
            req.setUserId(userId);
            req.setCity(city);
            req.setStatus(HubJoinRequestStatus.PENDING);
        }
        requests.save(req);
        // Notify all Super Admins that a join request awaits review.
        notifySuperAdmins(req.getUserId(), req.getCity(), req.getId());
        return row(req);
    }

    private void notifySuperAdmins(Long requesterId, String city, Long requestId) {
        List<User> admins = userRepository.findByRole(Role.SUPER_ADMIN);
        String requesterName = userRepository.findById(requesterId)
                .map(u -> u.getDisplayName() != null ? u.getDisplayName() : u.getUsername())
                .orElse("A member");
        String title = "Community join request";
        String message = requesterName + " wants to join " + city + ".";
        for (User admin : admins) {
            notifications.createNotification(admin.getId(), NotificationType.INTRODUCTION_RECEIVED,
                    title, message, requestId);
        }
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listPending(String city) {
        List<HubJoinRequest> found = (city == null || city.isBlank())
                ? requests.findByStatusOrderByRequestedAtAsc(HubJoinRequestStatus.PENDING)
                : requests.findByStatusAndCityIgnoreCaseOrderByRequestedAtAsc(HubJoinRequestStatus.PENDING, city);
        List<Map<String, Object>> out = new ArrayList<>();
        for (HubJoinRequest r : found) {
            out.add(row(r));
        }
        return out;
    }

    @Transactional
    public Map<String, Object> approve(Long requestId, Long adminId) {
        HubJoinRequest req = requirePending(requestId);
        req.setStatus(HubJoinRequestStatus.APPROVED);
        req.setReviewedAt(LocalDateTime.now());
        req.setReviewedBy(adminId);
        requests.save(req);
        memberships.join(req.getUserId(), req.getCity());
        return row(req);
    }

    @Transactional
    public Map<String, Object> reject(Long requestId, Long adminId, String reason) {
        HubJoinRequest req = requirePending(requestId);
        req.setStatus(HubJoinRequestStatus.REJECTED);
        req.setReviewedAt(LocalDateTime.now());
        req.setReviewedBy(adminId);
        req.setRejectReason(reason);
        requests.save(req);
        return row(req);
    }

    private HubJoinRequest requirePending(Long requestId) {
        HubJoinRequest req = requests.findById(requestId)
                .orElseThrow(() -> new ApiException("Join request not found", HttpStatus.NOT_FOUND));
        if (req.getStatus() != HubJoinRequestStatus.PENDING) {
            throw new ApiException("This request has already been reviewed", HttpStatus.CONFLICT);
        }
        return req;
    }

    private Map<String, Object> row(HubJoinRequest r) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", r.getId());
        m.put("userId", r.getUserId());
        m.put("city", r.getCity());
        m.put("status", r.getStatus().name());
        m.put("requestedAt", r.getRequestedAt());
        m.put("reviewedAt", r.getReviewedAt());
        m.put("reviewedBy", r.getReviewedBy());
        m.put("rejectReason", r.getRejectReason());
        return m;
    }
}
