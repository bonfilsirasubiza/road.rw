package com.roadnet.repository;

import com.roadnet.model.Payout;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PayoutRepository extends JpaRepository<Payout, Long> {
    List<Payout> findByStatusOrderByScheduledAtDesc(String status);
    List<Payout> findAllByOrderByCreatedAtDesc();
}
