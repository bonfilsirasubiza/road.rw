package com.roadnet.rewards.repository;

import com.roadnet.rewards.model.PointsAction;
import com.roadnet.rewards.model.PointsTransaction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface PointsTransactionRepository extends JpaRepository<PointsTransaction, Long> {

    List<PointsTransaction> findByUser_IdOrderByCreatedAtDesc(Long userId);

    boolean existsByUser_IdAndActionAndRefTypeAndRefId(Long userId, PointsAction action, String refType, Long refId);

    boolean existsByUser_IdAndActionAndRefTypeAndRefIdAndCreatedAtAfter(
            Long userId, PointsAction action, String refType, Long refId, LocalDateTime after);

    long countByActionAndRefType(PointsAction action, String refType);

    long countByAction(PointsAction action);

    long countByUser_Id(Long userId);

    List<PointsTransaction> findByActionAndRefType(PointsAction action, String refType);
}