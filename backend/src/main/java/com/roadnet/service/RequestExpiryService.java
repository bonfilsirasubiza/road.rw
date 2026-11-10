package com.roadnet.service;

import com.roadnet.model.FriendRequest;
import com.roadnet.model.IntroductionRequest;
import com.roadnet.model.enums.RequestStatus;
import com.roadnet.repository.FriendRequestRepository;
import com.roadnet.repository.IntroductionRequestRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Drops pending introductions and friend requests that were never answered.
 *
 * <p>Expiry runs on two triggers:
 * <ul>
 *   <li>an hourly sweep ({@code RequestExpiryScheduler}) so badges do not linger
 *       for members who never reload the page, and</li>
 *   <li>a lazy sweep at the head of every request listing, so the UI is correct
 *       the moment it is opened even if the scheduler has not run yet.</li>
 * </ul>
 *
 * <p>Expired rows are kept (status {@code EXPIRED}) rather than deleted so the
 * sender can see why a request disappeared and the pair is not offered again
 * immediately by the Discover backfill.
 */
@Service
public class RequestExpiryService {

    private static final Logger log = LoggerFactory.getLogger(RequestExpiryService.class);

    private final IntroductionRequestRepository introductionRequestRepository;
    private final FriendRequestRepository friendRequestRepository;

    public RequestExpiryService(IntroductionRequestRepository introductionRequestRepository,
                                FriendRequestRepository friendRequestRepository) {
        this.introductionRequestRepository = introductionRequestRepository;
        this.friendRequestRepository = friendRequestRepository;
    }

    @Transactional
    public int sweep() {
        return sweep(LocalDateTime.now());
    }

    @Transactional
    public int sweep(LocalDateTime now) {
        int expired = 0;
        expired += expireIntroductions(now);
        expired += expireFriendRequests(now);
        if (expired > 0) {
            log.info("Expired {} unanswered request(s)", expired);
        }
        return expired;
    }

    private int expireIntroductions(LocalDateTime now) {
        List<IntroductionRequest> stale = introductionRequestRepository.findExpiredPending(now);
        for (IntroductionRequest request : stale) {
            request.setStatus(RequestStatus.EXPIRED);
            request.setRespondedAt(now);
        }
        introductionRequestRepository.saveAll(stale);
        return stale.size();
    }

    private int expireFriendRequests(LocalDateTime now) {
        List<FriendRequest> stale = friendRequestRepository.findExpiredPending(now);
        for (FriendRequest request : stale) {
            request.setStatus(RequestStatus.EXPIRED);
            request.setRespondedAt(now);
        }
        friendRequestRepository.saveAll(stale);
        return stale.size();
    }
}
