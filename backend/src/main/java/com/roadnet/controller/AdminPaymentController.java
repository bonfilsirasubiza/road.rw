package com.roadnet.controller;

import com.roadnet.dto.PagedResponse;
import com.roadnet.dto.PaymentDashboardSummary;
import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.payment.dto.PaymentIntentResponse;
import com.roadnet.payment.service.PaymentGatewayService;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.PaymentService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasAnyRole('SUPER_ADMIN','FINANCE_ADMIN','ANALYST_READONLY')")
public class AdminPaymentController {

    private final PaymentService paymentService;
    private final PaymentGatewayService paymentGatewayService;

    public AdminPaymentController(PaymentService paymentService, PaymentGatewayService paymentGatewayService) {
        this.paymentService = paymentService;
        this.paymentGatewayService = paymentGatewayService;
    }

    @GetMapping("/payments/dashboard/summary")
    public ResponseEntity<PaymentDashboardSummary> dashboardSummary() {
        return ResponseEntity.ok(paymentService.getSummary());
    }

    @GetMapping("/transactions")
    public ResponseEntity<PagedResponse<Map<String, Object>>> listTransactions(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Long user,
            @RequestParam(required = false) String method,
            @RequestParam(required = false) String dateFrom,
            @RequestParam(required = false) String dateTo,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(paymentService.listTransactions(status, user, method, dateFrom, dateTo, page, size));
    }

    @GetMapping("/transactions/{id}")
    public ResponseEntity<Map<String, Object>> getTransaction(@PathVariable Long id) {
        return ResponseEntity.ok(paymentService.getTransaction(id));
    }

    @GetMapping("/transactions/export")
    public ResponseEntity<String> exportTransactions(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String method,
            @RequestParam(required = false) String dateFrom,
            @RequestParam(required = false) String dateTo) {
        String csv = paymentService.exportTransactions(status, method, dateFrom, dateTo);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=transactions.csv")
                .contentType(MediaType.TEXT_PLAIN)
                .body(csv);
    }

    @PostMapping("/refunds/{txnId}/initiate")
    public ResponseEntity<Map<String, String>> initiateRefund(@PathVariable Long txnId,
                                                               @RequestBody Map<String, String> body,
                                                               HttpServletRequest http) {
        String reason = body.getOrDefault("reason", "");
        return ResponseEntity.ok(paymentService.initiateRefund(txnId, reason, currentAdminId(), http.getRemoteAddr()));
    }

    @PostMapping("/refunds/{id}/approve")
    public ResponseEntity<Map<String, String>> approveRefund(@PathVariable Long id, HttpServletRequest http) {
        return ResponseEntity.ok(paymentService.approveRefund(id, currentAdminId(), http.getRemoteAddr()));
    }

    @PostMapping("/refunds/{id}/reject")
    public ResponseEntity<Map<String, String>> rejectRefund(@PathVariable Long id, HttpServletRequest http) {
        return ResponseEntity.ok(paymentService.rejectRefund(id, currentAdminId(), http.getRemoteAddr()));
    }

    @GetMapping("/refunds")
    public ResponseEntity<List<Map<String, Object>>> listRefunds(@RequestParam(required = false) String status) {
        return ResponseEntity.ok(paymentService.listRefunds(status));
    }

    @GetMapping("/payouts")
    public ResponseEntity<List<Map<String, Object>>> listPayouts(@RequestParam(required = false) String status) {
        return ResponseEntity.ok(paymentService.listPayouts(status));
    }

    @PostMapping("/payouts/{id}/hold")
    public ResponseEntity<Map<String, String>> holdPayout(@PathVariable Long id, HttpServletRequest http) {
        return ResponseEntity.ok(paymentService.holdPayout(id, currentAdminId(), http.getRemoteAddr()));
    }

    @PostMapping("/payouts/{id}/release")
    public ResponseEntity<Map<String, String>> releasePayout(@PathVariable Long id, HttpServletRequest http) {
        return ResponseEntity.ok(paymentService.releasePayout(id, currentAdminId(), http.getRemoteAddr()));
    }

    @GetMapping("/payment-methods")
    public ResponseEntity<List<Map<String, Object>>> listPaymentMethods() {
        return ResponseEntity.ok(paymentService.listPaymentMethods());
    }

    @GetMapping("/payments/status")
    public ResponseEntity<Map<String, Object>> paymentGatewayStatus() {
        return ResponseEntity.ok(Map.of(
                "provider", paymentGatewayService.isConfigured() ? "stripe" : null,
                "configured", paymentGatewayService.isConfigured()));
    }

    @GetMapping("/payments/intents")
    public ResponseEntity<List<PaymentIntentResponse>> listPaymentIntents(
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(paymentGatewayService.listIntentsForAdmin(status, page, size));
    }

    @PostMapping("/payments/reconcile")
    public ResponseEntity<Map<String, Object>> reconcilePaymentIntents(HttpServletRequest http) {
        int changed = paymentGatewayService.reconcileSweep();
        return ResponseEntity.ok(Map.of(
                "reconciled", changed > 0,
                "changed", changed));
    }

    @PutMapping("/payment-methods/{id}")
    public ResponseEntity<Map<String, String>> updatePaymentMethod(@PathVariable Long id,
                                                                    @RequestBody Map<String, Object> body,
                                                                    HttpServletRequest http) {
        Boolean enabled = body.containsKey("enabled") ? (Boolean) body.get("enabled") : null;
        return ResponseEntity.ok(paymentService.updatePaymentMethod(id, enabled, currentAdminId(), http.getRemoteAddr()));
    }

    @GetMapping("/fraud-flags")
    public ResponseEntity<List<Map<String, Object>>> listFraudFlags(@RequestParam(required = false) String status) {
        return ResponseEntity.ok(paymentService.listFraudFlags(status));
    }

    private Long currentAdminId() {
        User admin = CurrentUser.get();
        if (admin == null) {
            throw new ApiException("Not authenticated", org.springframework.http.HttpStatus.UNAUTHORIZED);
        }
        return admin.getId();
    }
}
