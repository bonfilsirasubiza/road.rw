package com.roadnet.controller;

import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.payment.dto.CreatePaymentIntentRequest;
import com.roadnet.payment.dto.PaymentIntentResponse;
import com.roadnet.payment.model.PaymentIntent;
import com.roadnet.payment.service.PaymentGatewayService;
import com.roadnet.security.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/payments")
public class PaymentsController {

    private final PaymentGatewayService gateway;

    public PaymentsController(PaymentGatewayService gateway) {
        this.gateway = gateway;
    }

    @PostMapping("/intents")
    public ResponseEntity<PaymentIntentResponse> createIntent(@Valid @RequestBody CreatePaymentIntentRequest request) {
        return ResponseEntity.ok(gateway.createIntent(requireUser(), request));
    }

    @GetMapping("/intents")
    public ResponseEntity<Page<PaymentIntent>> listMyIntents(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(gateway.listMyIntents(requireUser().getId(), page, size));
    }

    @GetMapping("/intents/{id}")
    public ResponseEntity<PaymentIntentResponse> getIntent(@PathVariable Long id) {
        return ResponseEntity.ok(gateway.get(requireUser(), id));
    }

    @PostMapping("/intents/{id}/confirm")
    public ResponseEntity<PaymentIntentResponse> confirm(@PathVariable Long id) {
        return ResponseEntity.ok(gateway.confirm(requireUser(), id));
    }

    @PostMapping("/intents/{id}/cancel")
    public ResponseEntity<PaymentIntentResponse> cancel(@PathVariable Long id) {
        return ResponseEntity.ok(gateway.cancel(requireUser(), id));
    }

    /**
     * Provider webhook endpoint. Signature-verified by the gateway; persisted
     * before reconciliation so replays are idempotent. Must stay unauthenticated
     * (the provider cannot carry a ROAD.rw JWT) - see SecurityConfig.
     */
    @PostMapping("/webhook")
    public ResponseEntity<Map<String, Object>> webhook(@RequestBody(required = false) String rawBody,
                                                       @RequestHeader(value = "Stripe-Signature", required = false) String signature,
                                                       jakarta.servlet.http.HttpServletRequest request) {
        if (rawBody == null || rawBody.isBlank()) {
            throw new ApiException("Empty webhook body", HttpStatus.BAD_REQUEST);
        }
        String outcome = gateway.processWebhook(signature, rawBody, request.getRemoteAddr());
        return ResponseEntity.ok(Map.of("received", true, "outcome", outcome));
    }

    private User requireUser() {
        User user = CurrentUser.get();
        if (user == null) {
            throw new ApiException("Not authenticated", HttpStatus.UNAUTHORIZED);
        }
        return user;
    }
}