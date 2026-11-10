package com.roadnet.payment.repository;

import com.roadnet.payment.model.PaymentIntent;
import com.roadnet.payment.model.PaymentIntentStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PaymentIntentRepository extends JpaRepository<PaymentIntent, Long> {

    Optional<PaymentIntent> findByUserIdAndIdempotencyKey(Long userId, String idempotencyKey);

    Optional<PaymentIntent> findByProviderPaymentId(String providerPaymentId);

    Page<PaymentIntent> findByStatus(PaymentIntentStatus status, Pageable pageable);

    Page<PaymentIntent> findByUserId(Long userId, Pageable pageable);
}