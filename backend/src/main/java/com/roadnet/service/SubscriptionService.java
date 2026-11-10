package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.Subscription;
import com.roadnet.model.enums.SubscriptionPlan;
import com.roadnet.repository.SubscriptionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class SubscriptionService {

    private final SubscriptionRepository subscriptionRepository;

    public SubscriptionService(SubscriptionRepository subscriptionRepository) {
        this.subscriptionRepository = subscriptionRepository;
    }

    public Subscription getActiveSubscription(Long userId) {
        return subscriptionRepository.findByUserIdAndActiveTrue(userId).orElse(null);
    }

    public Subscription activateSubscription(Long userId, SubscriptionPlan plan) {
        Optional<Subscription> existing = subscriptionRepository.findByUserIdAndActiveTrue(userId);
        if (existing.isPresent()) {
            Subscription sub = existing.get();
            sub.setPlan(plan);
            return subscriptionRepository.save(sub);
        }

        Subscription sub = new Subscription(userId, plan);
        return subscriptionRepository.save(sub);
    }

    public boolean canSendIntroduction(Long userId) {
        Subscription sub = getActiveSubscription(userId);
        return sub != null && sub.isEligibleToSendIntroduction();
    }
}
