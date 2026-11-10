package com.roadnet.rewards.repository;

import com.roadnet.rewards.model.WalletWithdrawal;
import com.roadnet.model.enums.WithdrawalStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface WalletWithdrawalRepository extends JpaRepository<WalletWithdrawal, Long> {

    List<WalletWithdrawal> findByUser_IdOrderByCreatedAtDesc(Long userId);

    List<WalletWithdrawal> findByStatusOrderByCreatedAtDesc(WithdrawalStatus status);

    Page<WalletWithdrawal> findAllByOrderByCreatedAtDesc(Pageable pageable);
}