package com.roadnet.controller.wallet;

import com.roadnet.model.User;
import com.roadnet.service.UserService;
import com.roadnet.service.wallet.WalletService;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController("walletsController")
@RequestMapping("/api/wallets")
public class WalletController {
    private final WalletService walletService;
    private final UserService userService;

    public WalletController(WalletService walletService, UserService userService) {
        this.walletService = walletService;
        this.userService = userService;
    }

    private User current(Authentication auth) {
        if (auth == null || auth.getName() == null) throw new RuntimeException("unauthenticated");
        return userService.findByEmail(auth.getName());
    }

    @GetMapping
    public ResponseEntity<?> get(Authentication auth) {
        User u = current(auth);
        var w = walletService.getWallet(u.getId());
        return ResponseEntity.ok(Map.of(
                "balanceMinor", w.getBalanceMinor(),
                "pointsBalance", w.getPointsBalance(),
                "holdMinor", w.getHoldMinor(),
                "currency", "RWF"
        ));
    }

    @GetMapping("/transactions")
    public ResponseEntity<?> history(Authentication auth, Pageable pageable) {
        User u = current(auth);
        return ResponseEntity.ok(walletService.history(u.getId(), pageable));
    }

    @PostMapping("/topup/initiate")
    public ResponseEntity<?> topupInitiate(Authentication auth, @RequestBody Map<String, Object> body) {
        User u = current(auth);
        Object amount = body.get("amountMinor");
        long amt = amount == null ? 0L : Long.parseLong(amount.toString());
        return ResponseEntity.ok(Map.of(
                "status", "PENDING",
                "amountMinor", amt,
                "currency", "RWF",
                "message", "Use existing payment flow to complete top-up"
        ));
    }

    @PostMapping("/withdraw")
    public ResponseEntity<?> withdraw(Authentication auth, @RequestBody Map<String, Object> body) {
        User u = current(auth);
        return ResponseEntity.ok(Map.of("status", "PENDING_APPROVAL", "message", "Withdrawal request submitted"));
    }
}
