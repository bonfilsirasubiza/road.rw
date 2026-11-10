package com.roadnet.repository;

import com.roadnet.model.Transaction;
import com.roadnet.model.enums.TransactionMethod;
import com.roadnet.model.enums.TransactionStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface TransactionRepository extends JpaRepository<Transaction, Long>, JpaSpecificationExecutor<Transaction> {

    static Specification<Transaction> filter(TransactionStatus status, TransactionMethod method,
                                             Long userId, LocalDateTime dateFrom, LocalDateTime dateTo) {
        return (root, query, cb) -> {
            java.util.ArrayList<jakarta.persistence.criteria.Predicate> ps = new java.util.ArrayList<>();
            if (status != null) {
                ps.add(cb.equal(root.get("status"), status));
            }
            if (method != null) {
                ps.add(cb.equal(root.get("method"), method));
            }
            if (userId != null) {
                ps.add(cb.equal(root.get("userId"), userId));
            }
            if (dateFrom != null) {
                ps.add(cb.greaterThanOrEqualTo(root.get("createdAt"), dateFrom));
            }
            if (dateTo != null) {
                ps.add(cb.lessThanOrEqualTo(root.get("createdAt"), dateTo));
            }
            query.orderBy(cb.desc(root.get("createdAt")));
            return cb.and(ps.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
    }

List<Transaction> findByUserIdOrderByCreatedAtDesc(Long userId);

List<Transaction> findByPaymentIntentId(Long paymentIntentId);

Optional<Transaction> findByIdempotencyKey(String idempotencyKey);

Optional<Transaction> findByProviderRef(String providerRef);

/** The member's own wallet rows, newest first, paged. */
Page<Transaction> findByUserIdOrderByCreatedAtDesc(Long userId, Pageable pageable);

Page<Transaction> findByUserIdAndTypeOrderByCreatedAtDesc(Long userId,
                                                          com.roadnet.model.enums.TransactionType type,
                                                          Pageable pageable);

    @Query("SELECT COALESCE(SUM(t.amount), 0) FROM Transaction t WHERE t.status = 'COMPLETED' AND t.type = 'BOOKING_PAYMENT'")
    BigDecimal sumCompletedBookingPayments();

    @Query("SELECT COALESCE(SUM(t.amount), 0) FROM Transaction t WHERE t.status = 'PENDING' AND t.type = 'PAYOUT'")
    BigDecimal sumPendingPayouts();

    @Query("SELECT COALESCE(SUM(t.amount), 0) FROM Transaction t WHERE t.status = 'COMPLETED' AND t.type = 'BOOKING_PAYMENT' AND t.createdAt >= :since")
    BigDecimal sumCompletedSince(@org.springframework.data.repository.query.Param("since") LocalDateTime since);

    @Query("SELECT COALESCE(SUM(t.amount), 0) FROM Transaction t WHERE t.status = 'COMPLETED' AND t.type = 'REFUND'")
    BigDecimal sumRefunds();

    @Query("SELECT COUNT(t) FROM Transaction t WHERE t.status = 'COMPLETED'")
    long countCompleted();

    @Query("SELECT COUNT(t) FROM Transaction t WHERE t.status = 'PENDING'")
    long countPending();

    @Query("SELECT COUNT(t) FROM Transaction t WHERE t.status = 'FAILED'")
    long countFailed();

    @Query("SELECT t.txnRef FROM Transaction t WHERE t.txnRef LIKE :prefix% ORDER BY t.txnRef DESC LIMIT 1")
    String findLatestTxnRefByPrefix(@org.springframework.data.repository.query.Param("prefix") String prefix);
}
