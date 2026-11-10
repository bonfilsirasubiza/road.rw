package com.roadnet.wallet;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.roadnet.model.User;
import com.roadnet.security.CurrentUser;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * The member-facing wallet.
 *
 * <p>Three rules are enforced here and not in the UI: withdrawals need a
 * verified email and a minimum amount, the confirm button is protected against
 * double submission by {@code idempotency_key}, and deposits are only
 * <em>started</em> here — the credit lands via {@link #webhook}.
 */
@RestController("walletCoreController")
@RequestMapping("/api/wallet")
public class WalletController {

    private static final Logger log = LoggerFactory.getLogger(WalletController.class);

    private final WalletService walletService;
    private final ObjectMapper objectMapper;
    /**
     * Only present when {@code roadnet.wallet.provider=sandbox}. Injected through
     * an ObjectProvider because a hard dependency would fail startup the moment a
     * real provider is configured.
     */
    private final ObjectProvider<SandboxWalletProvider> sandbox;
    private final boolean sandboxEnabled;
    private final String providerName;

    public WalletController(WalletService walletService,
                            ObjectMapper objectMapper,
                            ObjectProvider<SandboxWalletProvider> sandbox,
                            @Value("${roadnet.wallet.provider:sandbox}") String providerName,
                            @Value("${roadnet.wallet.sandbox-endpoint:false}") boolean sandboxEnabled) {
        this.walletService = walletService;
        this.objectMapper = objectMapper;
        this.sandbox = sandbox;
        this.providerName = providerName;
        this.sandboxEnabled = sandboxEnabled;
    }

    @GetMapping("/balance")
    public Map<String, Object> balance() {
        return walletService.balance(CurrentUser.get().getId());
    }

    @GetMapping("/transactions")
    public Page<Map<String, Object>> transactions(@RequestParam(defaultValue = "0") int page,
                                                  @RequestParam(defaultValue = "20") int size) {
        return walletService.transactions(CurrentUser.get().getId(), page, size);
    }

    @PostMapping("/deposit")
    public Map<String, Object> deposit(@RequestBody DepositRequest request) {
        User me = CurrentUser.get();
        return walletService.deposit(me, request.amount(), request.method(), request.phone(),
                request.idempotencyKey());
    }

    @PostMapping("/withdraw")
    public Map<String, Object> withdraw(@RequestBody WithdrawRequest request) {
        User me = CurrentUser.get();
        return walletService.withdraw(me, request.amount(), request.method(), request.phone(),
                request.idempotencyKey());
    }

    /**
     * The provider's callback. Must be reachable without a session, so it is
     * permitAll in SecurityConfig; authenticity comes from the signature.
     */
    @PostMapping("/webhook")
    public Map<String, Object> webhook(@RequestHeader(value = "X-Signature", required = false) String signature,
                                       @RequestBody(required = false) String rawBody) {
        return walletService.handleWebhook(signature, rawBody == null ? "" : rawBody);
    }

    /**
     * Sandbox helper: completes a pending deposit by delivering a correctly signed
     * webhook, so the credit path under test is the real one.
     *
     * <p>Gated behind {@code ROADNET_WALLET_SANDBOX_ENDPOINT=true} and refuses
     * outright whenever the configured provider is not the sandbox — shipping this
     * switch to production would let anyone mint themselves a balance.
     */
    @PostMapping("/sandbox/complete")
    public ResponseEntity<Map<String, Object>> sandboxComplete(@RequestBody Map<String, Object> body) {
        SandboxWalletProvider signer = sandbox.getIfAvailable();
        if (!sandboxEnabled || signer == null) {
            return ResponseEntity.status(404).build();
        }
        // The switch alone is not enough: if a real provider is configured, this
        // must never be reachable, or anyone could mint themselves a balance.
        if (!"sandbox".equalsIgnoreCase(providerName)) {
            log.warn("[WALLET] refused sandbox/complete because provider is {}", providerName);
            return ResponseEntity.status(404).build();
        }
        Object providerRef = body.get("providerRef");
        Object status = body.getOrDefault("status", "COMPLETED");
        if (providerRef == null) {
            return ResponseEntity.badRequest().build();
        }
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("providerRef", providerRef.toString());
        payload.put("status", status.toString());
        payload.put("currency", "RWF");
        try {
            String raw = objectMapper.writeValueAsString(payload);
            return ResponseEntity.ok(walletService.handleWebhook(signer.sign(raw), raw));
        } catch (Exception ex) {
            return ResponseEntity.badRequest().build();
        }
    }

    public record DepositRequest(BigDecimal amount, String method, String phone,
                                 String idempotencyKey) {
    }

    public record WithdrawRequest(BigDecimal amount, String method, String phone,
                                  String idempotencyKey) {
    }
}