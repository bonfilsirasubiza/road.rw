package com.roadnet.service;

import com.roadnet.dto.IntroductionResponse;
import com.roadnet.exception.ApiException;
import com.roadnet.model.Connection;
import com.roadnet.model.IntroductionRequest;
import com.roadnet.model.User;
import com.roadnet.model.enums.NotificationType;
import com.roadnet.model.enums.RequestStatus;
import com.roadnet.repository.ConnectionRepository;
import com.roadnet.repository.IntroductionRequestRepository;
import com.roadnet.repository.UserBlockRepository;
import com.roadnet.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class IntroductionService {

    private final IntroductionRequestRepository introductionRequestRepository;
    private final ConnectionRepository connectionRepository;
    private final ConnectionService connectionService;
    private final UserRepository userRepository;
    private final UserBlockRepository userBlockRepository;
    private final NotificationService notificationService;
    private final com.roadnet.rewards.service.RewardsCoreService rewardsCore;
    private final com.roadnet.service.AccessFormulaService accessFormula;

    public IntroductionService(IntroductionRequestRepository introductionRequestRepository,
                               ConnectionRepository connectionRepository,
                               ConnectionService connectionService,
                               UserRepository userRepository,
                               UserBlockRepository userBlockRepository,
                               NotificationService notificationService,
                               com.roadnet.rewards.service.RewardsCoreService rewardsCore,
                               com.roadnet.service.AccessFormulaService accessFormula) {
        this.introductionRequestRepository = introductionRequestRepository;
        this.connectionRepository = connectionRepository;
        this.connectionService = connectionService;
        this.userRepository = userRepository;
        this.userBlockRepository = userBlockRepository;
        this.notificationService = notificationService;
        this.rewardsCore = rewardsCore;
        this.accessFormula = accessFormula;
    }

    public Map<String, Object> getIntroUsage(Long userId) {
        User sender = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException("User not found", org.springframework.http.HttpStatus.NOT_FOUND));
        int limit = accessFormula.dailyLikeLimit(sender.getSubscriptionTier());
        long used = introductionRequestRepository.countBySenderIdAndCreatedAtAfter(userId, LocalDate.now().atStartOfDay());
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("used", used);
        out.put("limit", limit);
        out.put("remaining", limit > 0 ? Math.max(0L, limit - used) : 0);
        out.put("unlimited", limit == 0);
        return out;
    }

    public List<IntroductionResponse> getSentRequests(Long userId) {
        return introductionRequestRepository.findBySenderIdAndDeletedBySenderFalseOrderByCreatedAtDesc(userId).stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    public List<IntroductionResponse> getReceivedRequests(Long userId) {
        return introductionRequestRepository.findByRecipientIdAndDeletedByRecipientFalseOrderByCreatedAtDesc(userId).stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public IntroductionResponse deleteIntroduction(Long userId, Long requestId) {
        IntroductionRequest req = introductionRequestRepository.findById(requestId)
                .orElseThrow(() -> new ApiException("Introduction request not found", HttpStatus.NOT_FOUND));

        boolean isSender = req.getSenderId().equals(userId);
        boolean isRecipient = req.getRecipientId().equals(userId);
        if (!isSender && !isRecipient) {
            throw new ApiException("Not authorized to delete this introduction", HttpStatus.FORBIDDEN);
        }

        if (isSender) {
            req.setDeletedBySender(true);
        }
        if (isRecipient) {
            req.setDeletedByRecipient(true);
        }
        introductionRequestRepository.save(req);

        return toResponse(req);
    }

    @Transactional
    public IntroductionResponse sendIntroduction(Long senderId, Long recipientId, String message) {
        if (senderId.equals(recipientId)) {
            throw new ApiException("Cannot send introduction to yourself", HttpStatus.BAD_REQUEST);
        }

        User sender = userRepository.findById(senderId)
                .orElseThrow(() -> new ApiException("Sender not found", HttpStatus.NOT_FOUND));
        User recipient = userRepository.findById(recipientId)
                .orElseThrow(() -> new ApiException("Recipient not found", HttpStatus.NOT_FOUND));

        if (!recipient.isProfileCompleted()) {
            throw new ApiException("Recipient profile is not complete", HttpStatus.BAD_REQUEST);
        }

        if (!recipient.isAllowIntroductions()) {
            throw new ApiException("This member is not accepting introductions", HttpStatus.FORBIDDEN);
        }

        if (userBlockRepository.existsByBlockerIdAndBlockedId(senderId, recipientId)
                || userBlockRepository.existsByBlockerIdAndBlockedId(recipientId, senderId)) {
            throw new ApiException("You can no longer send an introduction to this member", HttpStatus.FORBIDDEN);
        }

        int dailyLimit = accessFormula.dailyLikeLimit(sender.getSubscriptionTier());
        if (dailyLimit > 0) {
            long sentToday = introductionRequestRepository.countBySenderIdAndCreatedAtAfter(
                    senderId, LocalDate.now().atStartOfDay());
            if (sentToday >= dailyLimit) {
                throw new ApiException("Free plan allows " + dailyLimit + " introductions per day. "
                        + "Upgrade to Plus for unlimited likes (STRATEGY §15).", HttpStatus.FORBIDDEN);
            }
        }

        boolean alreadyConnectedPair = connectionService.hasActiveConnectionBetween(senderId, recipientId);
        if (alreadyConnectedPair) {
            throw new ApiException("You are already connected with this individual.", HttpStatus.BAD_REQUEST);
        }

        Optional<IntroductionRequest> existingPending = introductionRequestRepository
                .findBySenderIdAndRecipientIdAndStatusAndDeletedBySenderFalse(senderId, recipientId, RequestStatus.PENDING);
        if (existingPending.isPresent()) {
            throw new ApiException("You already have a pending introduction to this person", HttpStatus.CONFLICT);
        }

        IntroductionRequest req = new IntroductionRequest();
        req.setSenderId(senderId);
        req.setRecipientId(recipientId);
        req.setMessage(message);
        req.setStatus(RequestStatus.PENDING);

        IntroductionRequest saved = introductionRequestRepository.save(req);

        rewardsCore.awardDailyMeaningfulInteraction(senderId, recipientId);

        notificationService.createNotification(
                recipientId,
                NotificationType.INTRODUCTION_RECEIVED,
                "New Introduction",
                sender.getDisplayName() + " sent you an introduction.",
                saved.getId(),
                NotificationAction.introduction(saved.getId())
        );

        return toResponse(saved);
    }

    @Transactional
    public IntroductionResponse acceptIntroduction(Long userId, Long requestId) {
        IntroductionRequest req = introductionRequestRepository.findById(requestId)
                .orElseThrow(() -> new ApiException("Introduction request not found", HttpStatus.NOT_FOUND));

        if (!req.getRecipientId().equals(userId)) {
            throw new ApiException("Not authorized to accept this request", HttpStatus.FORBIDDEN);
        }

        if (req.getStatus() != RequestStatus.PENDING) {
            throw new ApiException("This request is no longer pending", HttpStatus.BAD_REQUEST);
        }

        boolean alreadyConnectedPair = connectionService.hasActiveConnectionBetween(userId, req.getSenderId());
        if (alreadyConnectedPair) {
            throw new ApiException("You are already connected with this individual.", HttpStatus.BAD_REQUEST);
        }

        // One partner at a time. Friendships do not count towards this limit, so
        // a member with many friends can still accept a new match.
        if (connectionService.hasActiveConnection(req.getSenderId())
                || connectionService.hasActiveConnection(userId)) {
            throw new ApiException("Each individual can only be connected to one other person at a time.",
                    HttpStatus.CONFLICT);
        }

        req.setStatus(RequestStatus.ACCEPTED);
        introductionRequestRepository.save(req);

        Connection conn = new Connection(req.getSenderId(), userId);
        connectionRepository.save(conn);

        rewardsCore.awardOneTime(req.getSenderId(), com.roadnet.rewards.model.PointsAction.SUCCESSFUL_MATCH,
                "Introduction accepted");
        rewardsCore.awardOneTime(userId, com.roadnet.rewards.model.PointsAction.SUCCESSFUL_MATCH,
                "Introduction accepted");

        User sender = userRepository.findById(req.getSenderId()).orElse(null);
        notificationService.createNotification(
                req.getSenderId(),
                NotificationType.INTRODUCTION_ACCEPTED,
                "Introduction Accepted",
                "Your introduction was accepted. You are now connected!",
                conn.getId(),
                NotificationAction.chat(conn.getId())
        );

        notificationService.createNotification(
                userId,
                NotificationType.CONNECTION_CREATED,
                "Connection Created",
                "You are now connected with " + (sender != null ? sender.getDisplayName() : "someone") + ".",
                conn.getId(),
                NotificationAction.chat(conn.getId())
        );

        return toResponse(req);
    }

    @Transactional
    public IntroductionResponse declineIntroduction(Long userId, Long requestId) {
        IntroductionRequest req = introductionRequestRepository.findById(requestId)
                .orElseThrow(() -> new ApiException("Introduction request not found", HttpStatus.NOT_FOUND));

        if (!req.getRecipientId().equals(userId)) {
            throw new ApiException("Not authorized to decline this request", HttpStatus.FORBIDDEN);
        }

        if (req.getStatus() != RequestStatus.PENDING) {
            throw new ApiException("This request is no longer pending", HttpStatus.BAD_REQUEST);
        }

        req.setStatus(RequestStatus.DECLINED);
        introductionRequestRepository.save(req);

        userRepository.findById(req.getSenderId()).ifPresent(sender ->
                notificationService.createNotification(
                        sender.getId(),
                        NotificationType.INTRODUCTION_DECLINED,
                        "Introduction Declined",
                        "Your introduction was declined.",
                        req.getId()
                ));

        return toResponse(req);
    }

    @Transactional
    public IntroductionResponse maybeLaterIntroduction(Long userId, Long requestId) {
        IntroductionRequest req = introductionRequestRepository.findById(requestId)
                .orElseThrow(() -> new ApiException("Introduction request not found", HttpStatus.NOT_FOUND));

        if (!req.getRecipientId().equals(userId)) {
            throw new ApiException("Not authorized to update this request", HttpStatus.FORBIDDEN);
        }

        if (req.getStatus() != RequestStatus.PENDING) {
            throw new ApiException("This request is no longer pending", HttpStatus.BAD_REQUEST);
        }

        req.setStatus(RequestStatus.MAYBE_LATER);
        introductionRequestRepository.save(req);

        return toResponse(req);
    }

    @Transactional
    public void cancelIntroduction(Long userId, Long requestId) {
        IntroductionRequest req = introductionRequestRepository.findById(requestId)
                .orElseThrow(() -> new ApiException("Introduction request not found", HttpStatus.NOT_FOUND));

        if (!req.getSenderId().equals(userId)) {
            throw new ApiException("Not authorized to cancel this request", HttpStatus.FORBIDDEN);
        }

        if (req.getStatus() != RequestStatus.PENDING) {
            throw new ApiException("This request is no longer pending", HttpStatus.BAD_REQUEST);
        }

        req.setStatus(RequestStatus.CANCELLED);
        introductionRequestRepository.save(req);

        userRepository.findById(req.getRecipientId()).ifPresent(recipient ->
                notificationService.createNotification(
                        recipient.getId(),
                        NotificationType.INTRODUCTION_CANCELLED,
                        "Introduction Cancelled",
                        "An introduction request was cancelled by the sender.",
                        req.getId()
                ));
    }

    private IntroductionResponse toResponse(IntroductionRequest req) {
        User sender = userRepository.findById(req.getSenderId()).orElse(null);
        User recipient = userRepository.findById(req.getRecipientId()).orElse(null);

        return IntroductionResponse.from(
                req,
                sender != null ? sender.getDisplayName() : "Unknown",
                sender != null && !sender.shouldHidePhotos() ? sender.getProfileImage() : null,
                recipient != null ? recipient.getDisplayName() : "Unknown",
                recipient != null && !recipient.shouldHidePhotos() ? recipient.getProfileImage() : null
        );
    }
}
