package com.roadnet.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.roadnet.dto.PagedResponse;
import com.roadnet.dto.PaymentDashboardSummary;
import com.roadnet.exception.ApiException;
import com.roadnet.model.FraudFlag;
import com.roadnet.model.Payout;
import com.roadnet.model.PaymentMethodConfig;
import com.roadnet.model.RefundRequest;
import com.roadnet.model.Transaction;
import com.roadnet.model.enums.FraudFlagStatus;
import com.roadnet.model.enums.PayoutStatus;
import com.roadnet.model.enums.RefundStatus;
import com.roadnet.model.enums.TransactionMethod;
import com.roadnet.model.enums.TransactionStatus;
import com.roadnet.repository.FraudFlagRepository;
import com.roadnet.repository.PayoutRepository;
import com.roadnet.repository.PaymentMethodConfigRepository;
import com.roadnet.repository.RefundRequestRepository;
import com.roadnet.repository.TransactionRepository;
import com.roadnet.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

    private final TransactionRepository transactionRepository;
    private final RefundRequestRepository refundRequestRepository;
    private final PayoutRepository payoutRepository;
    private final PaymentMethodConfigRepository paymentMethodConfigRepository;
    private final FraudFlagRepository fraudFlagRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public PaymentService(TransactionRepository transactionRepository,
                          RefundRequestRepository refundRequestRepository,
                          PayoutRepository payoutRepository,
                          PaymentMethodConfigRepository paymentMethodConfigRepository,
                          FraudFlagRepository fraudFlagRepository,
                          UserRepository userRepository,
                          AuditService auditService) {
        this.transactionRepository = transactionRepository;
        this.refundRequestRepository = refundRequestRepository;
        this.payoutRepository = payoutRepository;
        this.paymentMethodConfigRepository = paymentMethodConfigRepository;
        this.fraudFlagRepository = fraudFlagRepository;
        this.userRepository = userRepository;
        this.auditService = auditService;
    }

    public PaymentDashboardSummary getSummary() {
        return new PaymentDashboardSummary(
                transactionRepository.sumCompletedBookingPayments(),
                transactionRepository.sumPendingPayouts(),
                transactionRepository.sumCompletedSince(LocalDateTime.now().withDayOfMonth(1).withHour(0).withMinute(0).withSecond(0).withNano(0)),
                transactionRepository.sumRefunds(),
                transactionRepository.countCompleted(),
                transactionRepository.countPending(),
                transactionRepository.countFailed()
        );
    }

    public PagedResponse<Map<String, Object>> listTransactions(String status, Long userId, String method,
                                                                String dateFrom, String dateTo, int page, int size) {
        LocalDateTime from = dateFrom != null ? LocalDateTime.parse(dateFrom + "T00:00:00") : null;
        LocalDateTime to = dateTo != null ? LocalDateTime.parse(dateTo + "T23:59:59") : null;

        Page<Transaction> result = transactionRepository.findAll(
                TransactionRepository.filter(
                        parseEnum(status, TransactionStatus.class), parseEnum(method, TransactionMethod.class),
                        userId, from, to),
                PageRequest.of(page, size));

        List<Map<String, Object>> content = result.getContent().stream()
                .map(this::mapTransaction)
                .toList();

        return new PagedResponse<>(content, result.getTotalElements(), result.getTotalPages(),
                result.getNumber(), result.getSize(), result.isFirst(), result.isLast());
    }

    public Map<String, Object> getTransaction(Long id) {
        Transaction txn = transactionRepository.findById(id)
                .orElseThrow(() -> new ApiException("Transaction not found", HttpStatus.NOT_FOUND));
        return mapTransaction(txn);
    }

    @Transactional
    public Map<String, String> initiateRefund(Long txnId, String reason, Long adminId, String ip) {
        Transaction txn = transactionRepository.findById(txnId)
                .orElseThrow(() -> new ApiException("Transaction not found", HttpStatus.NOT_FOUND));

        if (refundRequestRepository.findByTransactionId(txnId) != null) {
            throw new ApiException("Refund already requested for this transaction", HttpStatus.CONFLICT);
        }

        RefundRequest rr = new RefundRequest();
        rr.setTransactionId(txnId);
        rr.setReason(reason);
        rr.setStatus(RefundStatus.REQUESTED);
        refundRequestRepository.save(rr);

        Map<String, Object> auditDetail = new HashMap<>();
        auditDetail.put("reason", reason != null ? reason : "");
        auditDetail.put("refundId", rr.getId());
        auditService.record(adminId, "REFUND_INITIATED", "Transaction", String.valueOf(txnId),
                null, auditDetail, ip);

        return Map.of("message", "Refund request initiated", "refundId", String.valueOf(rr.getId()));
    }

    @Transactional
    public Map<String, String> approveRefund(Long refundId, Long adminId, String ip) {
        RefundRequest rr = refundRequestRepository.findById(refundId)
                .orElseThrow(() -> new ApiException("Refund request not found", HttpStatus.NOT_FOUND));

        if (rr.getStatus() != RefundStatus.REQUESTED) {
            throw new ApiException("Refund is not in REQUESTED status", HttpStatus.CONFLICT);
        }

        String before = statusToJson(rr);
        rr.setStatus(RefundStatus.APPROVED);
        rr.setApprovedByAdminId(adminId);
        rr.setResolvedAt(LocalDateTime.now());
        refundRequestRepository.save(rr);

        Transaction txn = transactionRepository.findById(rr.getTransactionId()).orElse(null);
        if (txn != null) {
            Transaction refundTxn = new Transaction();
            refundTxn.setTxnRef(generateNextTxnRef());
            refundTxn.setUserId(txn.getUserId());
            refundTxn.setBookingId(txn.getBookingId());
            refundTxn.setType(com.roadnet.model.enums.TransactionType.REFUND);
            refundTxn.setMethod(txn.getMethod());
            refundTxn.setStatus(TransactionStatus.COMPLETED);
            refundTxn.setAmount(txn.getAmount());
            refundTxn.setCurrency(txn.getCurrency());
            transactionRepository.save(refundTxn);
        }

        auditService.record(adminId, "REFUND_APPROVED", "RefundRequest", String.valueOf(refundId),
                before, statusToJson(rr), ip);

        return Map.of("message", "Refund approved");
    }

    @Transactional
    public Map<String, String> rejectRefund(Long refundId, Long adminId, String ip) {
        RefundRequest rr = refundRequestRepository.findById(refundId)
                .orElseThrow(() -> new ApiException("Refund request not found", HttpStatus.NOT_FOUND));

        if (rr.getStatus() != RefundStatus.REQUESTED) {
            throw new ApiException("Refund is not in REQUESTED status", HttpStatus.CONFLICT);
        }

        String before = statusToJson(rr);
        rr.setStatus(RefundStatus.REJECTED);
        rr.setApprovedByAdminId(adminId);
        rr.setResolvedAt(LocalDateTime.now());
        refundRequestRepository.save(rr);

        auditService.record(adminId, "REFUND_REJECTED", "RefundRequest", String.valueOf(refundId),
                before, statusToJson(rr), ip);

        return Map.of("message", "Refund rejected");
    }

    public List<Map<String, Object>> listRefunds(String status) {
        List<RefundRequest> list = status != null && !status.isBlank()
                ? refundRequestRepository.findByStatusOrderByCreatedAtDesc(status)
                : refundRequestRepository.findAllByOrderByCreatedAtDesc();
        return list.stream().map(this::mapRefund).toList();
    }

    public List<Map<String, Object>> listPayouts(String status) {
        List<Payout> list = status != null && !status.isBlank()
                ? payoutRepository.findByStatusOrderByScheduledAtDesc(status)
                : payoutRepository.findAllByOrderByCreatedAtDesc();
        return list.stream().map(this::mapPayout).toList();
    }

    @Transactional
    public Map<String, String> holdPayout(Long payoutId, Long adminId, String ip) {
        Payout payout = payoutRepository.findById(payoutId)
                .orElseThrow(() -> new ApiException("Payout not found", HttpStatus.NOT_FOUND));
        if (payout.getStatus() != PayoutStatus.PENDING) {
            throw new ApiException("Payout is not in PENDING status", HttpStatus.CONFLICT);
        }
        String before = statusToJson(payout);
        payout.setStatus(PayoutStatus.HELD);
        payoutRepository.save(payout);
        auditService.record(adminId, "PAYOUT_HELD", "Payout", String.valueOf(payoutId), before, statusToJson(payout), ip);
        return Map.of("message", "Payout held");
    }

    @Transactional
    public Map<String, String> releasePayout(Long payoutId, Long adminId, String ip) {
        Payout payout = payoutRepository.findById(payoutId)
                .orElseThrow(() -> new ApiException("Payout not found", HttpStatus.NOT_FOUND));
        if (payout.getStatus() != PayoutStatus.HELD) {
            throw new ApiException("Payout is not in HELD status", HttpStatus.CONFLICT);
        }
        String before = statusToJson(payout);
        payout.setStatus(PayoutStatus.RELEASED);
        payoutRepository.save(payout);
        auditService.record(adminId, "PAYOUT_RELEASED", "Payout", String.valueOf(payoutId), before, statusToJson(payout), ip);
        return Map.of("message", "Payout released");
    }

    public List<Map<String, Object>> listPaymentMethods() {
        return paymentMethodConfigRepository.findAll().stream()
                .map(this::mapPaymentMethod)
                .toList();
    }

    @Transactional
    public Map<String, String> updatePaymentMethod(Long id, Boolean enabled, Long adminId, String ip) {
        PaymentMethodConfig pmc = paymentMethodConfigRepository.findById(id)
                .orElseThrow(() -> new ApiException("Payment method not found", HttpStatus.NOT_FOUND));
        String before = statusToJson(pmc);
        if (enabled != null) pmc.setEnabled(enabled);
        paymentMethodConfigRepository.save(pmc);
        auditService.record(adminId, "PAYMENT_METHOD_UPDATED", "PaymentMethodConfig", String.valueOf(id), before, statusToJson(pmc), ip);
        return Map.of("message", "Payment method updated");
    }

    public List<Map<String, Object>> listFraudFlags(String status) {
        List<FraudFlag> list = status != null && !status.isBlank()
                ? fraudFlagRepository.findByStatusOrderByCreatedAtDesc(status)
                : fraudFlagRepository.findAllByOrderByCreatedAtDesc();
        return list.stream().map(this::mapFraudFlag).toList();
    }

    public String exportTransactions(String status, String method, String dateFrom, String dateTo) {
        LocalDateTime from = dateFrom != null ? LocalDateTime.parse(dateFrom + "T00:00:00") : null;
        LocalDateTime to = dateTo != null ? LocalDateTime.parse(dateTo + "T23:59:59") : null;

        Page<Transaction> result = transactionRepository.findAll(
                TransactionRepository.filter(
                        parseEnum(status, TransactionStatus.class), parseEnum(method, TransactionMethod.class),
                        null, from, to),
                PageRequest.of(0, 10000));

        StringBuilder csv = new StringBuilder();
        csv.append("TxnRef,User ID,Type,Method,Status,Amount,Currency,Created At\n");
        for (Transaction t : result.getContent()) {
            csv.append(String.format("%s,%d,%s,%s,%s,%s,%s,%s\n",
                    t.getTxnRef(), t.getUserId(), t.getType(), t.getMethod(),
                    t.getStatus(), t.getAmount(), t.getCurrency(), t.getCreatedAt()));
        }
        return csv.toString();
    }

    private static <T extends Enum<T>> T parseEnum(String value, Class<T> enumType) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return Enum.valueOf(enumType, value.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    private Map<String, Object> mapTransaction(Transaction t) {
        Map<String, Object> m = new HashMap<>();
        m.put("id", t.getId());
        m.put("txnRef", t.getTxnRef());
        m.put("bookingId", t.getBookingId());
        m.put("userId", t.getUserId());
        m.put("type", t.getType().name());
        m.put("method", t.getMethod().name());
        m.put("status", t.getStatus().name());
        m.put("amount", t.getAmount());
        m.put("currency", t.getCurrency());
        m.put("createdAt", t.getCreatedAt());
        return m;
    }

    private Map<String, Object> mapRefund(RefundRequest rr) {
        Map<String, Object> m = new HashMap<>();
        m.put("id", rr.getId());
        m.put("transactionId", rr.getTransactionId());
        m.put("reason", rr.getReason());
        m.put("status", rr.getStatus().name());
        m.put("approvedByAdminId", rr.getApprovedByAdminId());
        m.put("createdAt", rr.getCreatedAt());
        m.put("resolvedAt", rr.getResolvedAt());
        return m;
    }

    private Map<String, Object> mapPayout(Payout p) {
        Map<String, Object> m = new HashMap<>();
        m.put("id", p.getId());
        m.put("providerId", p.getProviderId());
        m.put("amount", p.getAmount());
        m.put("status", p.getStatus().name());
        m.put("scheduledAt", p.getScheduledAt());
        m.put("createdAt", p.getCreatedAt());
        return m;
    }

    private Map<String, Object> mapPaymentMethod(PaymentMethodConfig pmc) {
        Map<String, Object> m = new HashMap<>();
        m.put("id", pmc.getId());
        m.put("method", pmc.getMethod().name());
        m.put("enabled", pmc.isEnabled());
        m.put("gatewayName", pmc.getGatewayName());
        return m;
    }

    private Map<String, Object> mapFraudFlag(FraudFlag ff) {
        Map<String, Object> m = new HashMap<>();
        m.put("id", ff.getId());
        m.put("transactionId", ff.getTransactionId());
        m.put("reason", ff.getReason());
        m.put("status", ff.getStatus().name());
        m.put("createdAt", ff.getCreatedAt());
        return m;
    }

    private String generateNextTxnRef() {
        String prefix = "TXN-2025-";
        String latest = transactionRepository.findLatestTxnRefByPrefix(prefix);
        int next = 100;
        if (latest != null) {
            try {
                next = Integer.parseInt(latest.substring(prefix.length())) + 1;
            } catch (NumberFormatException ignored) {}
        }
        return String.format("%s%05d", prefix, next);
    }

    private String statusToJson(Object entity) {
        if (entity == null) return null;
        try {
            return objectMapper.writeValueAsString(entity);
        } catch (Exception e) {
            return String.valueOf(entity);
        }
    }
}
