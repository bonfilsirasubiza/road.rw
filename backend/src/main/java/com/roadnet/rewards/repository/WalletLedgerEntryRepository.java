package com.roadnet.rewards.repository;

import com.roadnet.rewards.model.WalletLedgerEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface WalletLedgerEntryRepository extends JpaRepository<WalletLedgerEntry, Long> {

    List<WalletLedgerEntry> findByUser_IdOrderByCreatedAtDesc(Long userId);

    Page<WalletLedgerEntry> findAllByOrderByCreatedAtDesc(Pageable pageable);
}