package com.roadnet.receipt.repository;

import com.roadnet.receipt.model.Receipt;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ReceiptRepository extends JpaRepository<Receipt, Long> {

    Optional<Receipt> findByPaymentIntentId(Long paymentIntentId);

    Optional<Receipt> findByReceiptNumber(String receiptNumber);

    Optional<Receipt> findByVerificationCode(String verificationCode);

    Page<Receipt> findByUserId(Long userId, Pageable pageable);

    /** Next value of the receipt-number sequence (never reused). */
    @Query(value = "SELECT nextval('receipt_number_seq')", nativeQuery = true)
    Long nextReceiptSeq();
}
