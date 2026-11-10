package com.roadnet.rewards.controller;

import com.roadnet.model.organization.Organization;
import com.roadnet.model.enums.Role;
import com.roadnet.rewards.model.PointsTransaction;
import com.roadnet.rewards.model.RoadEvent;
import com.roadnet.rewards.model.SponsorLevel;
import com.roadnet.rewards.service.RewardsAdminService;
import com.roadnet.rewards.service.WalletWithdrawalService;
import com.roadnet.model.User;
import com.roadnet.security.CurrentUser;
import org.springframework.data.domain.Page;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/rewards")
public class AdminRewardsController {

    private final RewardsAdminService service;
    private final WalletWithdrawalService withdrawals;

    public AdminRewardsController(RewardsAdminService service,
                                  WalletWithdrawalService withdrawals) {
        this.service = service;
        this.withdrawals = withdrawals;
    }

    private void requireAdmin() {
        User u = CurrentUser.get();
        if (u == null) {
            throw new com.roadnet.exception.ApiException("Not authenticated", org.springframework.http.HttpStatus.UNAUTHORIZED);
        }
        if (u.getRole() == Role.USER) {
            throw new com.roadnet.exception.ApiException("Admin access required", org.springframework.http.HttpStatus.FORBIDDEN);
        }
    }

    /**
     * Cash-out review moves real money, so it is restricted to the finance and
     * super-admin roles rather than any non-member admin.
     */
    private User requireFinance() {
        User u = CurrentUser.get();
        if (u == null) {
            throw new com.roadnet.exception.ApiException("Not authenticated",
                    org.springframework.http.HttpStatus.UNAUTHORIZED);
        }
        if (u.getRole() != Role.SUPER_ADMIN && u.getRole() != Role.FINANCE_ADMIN) {
            throw new com.roadnet.exception.ApiException(
                    "Finance or super admin access required to review cash-outs",
                    org.springframework.http.HttpStatus.FORBIDDEN);
        }
        return u;
    }

    @GetMapping("/dashboard")
    public Map<String, Object> dashboard() {
        requireAdmin();
        return service.dashboard();
    }

    @GetMapping("/points-ledger")
    public Page<PointsTransaction> pointsLedger(@RequestParam(defaultValue = "0") int page,
                                                @RequestParam(defaultValue = "20") int size) {
        requireAdmin();
        return service.ledger(page, size);
    }

    @GetMapping("/wallet-ledger")
    public Page<?> walletLedger(@RequestParam(defaultValue = "0") int page,
                                @RequestParam(defaultValue = "20") int size) {
        requireAdmin();
        return service.walletLedger(page, size);
    }

    @GetMapping("/cards")
    public Object cards() {
        requireAdmin();
        return service.cards();
    }

    @GetMapping("/events")
    public Object events() {
        requireAdmin();
        return service.events();
    }

    @PostMapping("/points/bonus")
    public Map<String, Object> bonusPoints(@RequestBody Map<String, Object> body) {
        requireAdmin();
        Long userId = body.get("userId") == null ? null : Long.valueOf(body.get("userId").toString());
        long amount = body.get("amount") == null ? 0 : Long.parseLong(body.get("amount").toString());
        String reason = body.get("reason") == null ? null : body.get("reason").toString();
        if (userId == null) {
            throw new com.roadnet.exception.ApiException("userId is required", org.springframework.http.HttpStatus.BAD_REQUEST);
        }
        return service.bonusPoints(userId, amount, reason);
    }

    // ---------- Cash-out review ----------

    @GetMapping("/withdrawals/pending")
    public Object pendingWithdrawals() {
        requireFinance();
        return withdrawals.pending();
    }

    @PostMapping("/withdrawals/{id}/approve")
    public Map<String, Object> approveWithdrawal(@PathVariable Long id,
                                                @RequestBody(required = false) Map<String, String> body) {
        User admin = requireFinance();
        return withdrawals.approve(id, admin, body == null ? null : body.get("notes"));
    }

    @PostMapping("/withdrawals/{id}/reject")
    public Map<String, Object> rejectWithdrawal(@PathVariable Long id,
                                               @RequestBody(required = false) Map<String, String> body) {
        User admin = requireFinance();
        return withdrawals.reject(id, admin, body == null ? null : body.get("notes"));
    }

    @PostMapping("/withdrawals/{id}/paid")
    public Map<String, Object> markWithdrawalPaid(@PathVariable Long id,
                                                  @RequestBody(required = false) Map<String, String> body) {
        User admin = requireFinance();
        return withdrawals.markPaid(id, admin, body == null ? null : body.get("notes"));
    }

    // ---------- Sponsorship ----------

    @GetMapping("/sponsors")
    public List<Organization> listSponsors() {
        requireAdmin();
        return service.listPotentialSponsors();
    }

    @PostMapping("/events/{eventId}/sponsor")
    public RoadEvent assignSponsor(@PathVariable Long eventId,
                                   @RequestBody Map<String, Object> body) {
        requireAdmin();
        Long sponsorId = body.get("sponsorId") == null ? null : Long.valueOf(body.get("sponsorId").toString());
        String levelStr = body.get("sponsorLevel") == null ? null : body.get("sponsorLevel").toString();
        SponsorLevel level = levelStr == null ? SponsorLevel.COMMUNITY : SponsorLevel.valueOf(levelStr);
        return service.assignSponsor(eventId, sponsorId, level);
    }

    @DeleteMapping("/events/{eventId}/sponsor")
    public RoadEvent removeSponsor(@PathVariable Long eventId) {
        requireAdmin();
        return service.removeSponsor(eventId);
    }
}