package com.roadnet.rewards.controller;

import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.repository.UserRepository;
import com.roadnet.rewards.model.BoostType;
import com.roadnet.rewards.model.CardCategory;
import com.roadnet.rewards.model.EventCategory;
import com.roadnet.rewards.service.CardWalletService;
import com.roadnet.rewards.service.EventService;
import com.roadnet.rewards.service.RewardsCoreService;
import com.roadnet.rewards.service.SeatHoldService;
import com.roadnet.rewards.service.WalletWithdrawalService;
import com.roadnet.security.CurrentUser;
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
@RequestMapping("/api/rewards")
public class RewardsController {

    private final RewardsCoreService core;
    private final CardWalletService wallet;
    private final EventService events;
    private final UserRepository userRepository;
    private final WalletWithdrawalService withdrawals;
    private final SeatHoldService seatHolds;

    public RewardsController(RewardsCoreService core, CardWalletService wallet, EventService events,
                             UserRepository userRepository, WalletWithdrawalService withdrawals,
                             SeatHoldService seatHolds) {
        this.core = core;
        this.wallet = wallet;
        this.events = events;
        this.userRepository = userRepository;
        this.withdrawals = withdrawals;
        this.seatHolds = seatHolds;
    }

    private Long uid() {
        User u = CurrentUser.get();
        return u == null ? null : u.getId();
    }

    // ---------- Points / Status / Badges ----------

    @GetMapping
    public Map<String, Object> overview() {
        return core.overview(uid());
    }

    @GetMapping("/history")
    public Object history() {
        return core.history(uid());
    }

    @GetMapping("/rules")
    public Object rules() {
        return core.earnRules();
    }

    @GetMapping("/status")
    public Map<String, Object> status() {
        return core.status(uid());
    }

    @GetMapping("/badges")
    public Object badges() {
        return core.badges(uid());
    }

    // ---------- Boosts ----------

    @PostMapping("/boosts/{type}")
    public Map<String, Object> activateBoost(@PathVariable BoostType type) {
        return core.activateBoost(uid(), type);
    }

    @PostMapping("/boosts/purchase")
    public Map<String, Object> purchaseBoost() {
        return core.purchaseBoost(uid());
    }

    @PostMapping("/boosts/gift")
    public Map<String, Object> giftBoost(@RequestBody Map<String, Object> body) {
        Long recipientId = body.get("recipientId") == null ? null : Long.valueOf(String.valueOf(body.get("recipientId")));
        if (recipientId == null && body.get("username") != null) {
            String username = String.valueOf(body.get("username")).trim().toLowerCase();
            recipientId = userRepository.findByUsername(username)
                    .map(User::getId)
                    .orElseThrow(() -> new ApiException("No member with username @" + username,
                            org.springframework.http.HttpStatus.NOT_FOUND));
        }
        if (recipientId == null) {
            throw new ApiException("recipientId or username is required", org.springframework.http.HttpStatus.BAD_REQUEST);
        }
        return core.giftBoost(uid(), recipientId);
    }

    // ---------- Milestones ----------

    @GetMapping("/milestones")
    public Object milestones() {
        return core.milestones(uid());
    }

    // ---------- Missions ----------

    @GetMapping("/missions")
    public Object missions() {
        return core.missions(uid());
    }

    @PostMapping("/missions/{missionId}/claim")
    public Map<String, Object> claimMission(@PathVariable Long missionId) {
        return core.claimMission(uid(), missionId);
    }

    // ---------- Referrals ----------

    @PostMapping("/referral/apply")
    public Map<String, Object> applyReferral(@RequestBody Map<String, String> body) {
        return core.applyReferral(uid(), body.get("code"));
    }

    @GetMapping("/referral/summary")
    public Map<String, Object> referralSummary() {
        return core.referralSummary(uid());
    }

    // ---------- Wallet ----------

    @GetMapping("/wallet")
    public Map<String, Object> wallet() {
        return wallet.overview(uid());
    }

    @PostMapping("/wallet/topup")
    public Map<String, Object> topUp(@RequestBody Map<String, Long> body) {
        return wallet.topUp(uid(), body.getOrDefault("amount", 0L));
    }

    // ---------- Cash-out (20% fee, super-admin review) ----------

    @GetMapping("/wallet/withdrawals/policy")
    public Map<String, Object> withdrawalPolicy() {
        return withdrawals.policy();
    }

    @GetMapping("/wallet/withdrawals")
    public Object myWithdrawals() {
        return withdrawals.mine(uid());
    }

    @PostMapping("/wallet/withdrawals")
    public Map<String, Object> requestWithdrawal(@RequestBody Map<String, Object> body) {
        long amount = body.get("amount") == null ? 0 : Long.parseLong(body.get("amount").toString());
        String method = body.get("payoutMethod") == null ? null : body.get("payoutMethod").toString();
        String details = body.get("payoutDetails") == null ? null : body.get("payoutDetails").toString();
        return withdrawals.request(uid(), amount, method, details);
    }

    @PostMapping("/wallet/withdrawals/{id}/cancel")
    public Map<String, Object> cancelWithdrawal(@PathVariable Long id) {
        return withdrawals.cancel(uid(), id);
    }

    // ---------- Cards ----------

    @GetMapping("/cards")
    public Object cards(@RequestParam(required = false) CardCategory category) {
        return wallet.catalogue(category);
    }

    /** Catalogue tabs in browsing order (Social, Relationship, Tickets, Life, Premium). */
    @GetMapping("/cards/categories")
    public List<Map<String, Object>> cardCategories() {
        return wallet.catalogueTabs();
    }

    @PostMapping("/cards/send")
    public Map<String, Object> sendCard(@RequestBody Map<String, Object> body) {
        Long cardId = Long.valueOf(String.valueOf(body.get("cardId")));
        Long recipientId = Long.valueOf(String.valueOf(body.get("recipientId")));
        String message = body.get("message") == null ? null : String.valueOf(body.get("message"));
        return wallet.send(uid(), cardId, recipientId, message);
    }

    @PostMapping("/cards/{instanceId}/accept")
    public Map<String, Object> acceptCard(@PathVariable Long instanceId) {
        return wallet.accept(uid(), instanceId);
    }

    @PostMapping("/cards/{instanceId}/withdraw")
    public Map<String, Object> withdrawCard(@PathVariable Long instanceId) {
        return wallet.withdraw(uid(), instanceId);
    }

    @GetMapping("/cards/sent")
    public Object sentCards() {
        return wallet.sent(uid());
    }

    @GetMapping("/cards/received")
    public Object receivedCards() {
        return wallet.received(uid());
    }

    @GetMapping("/card-recipients")
    public Object cardRecipients(@RequestParam(required = false) String q) {
        return wallet.recipientSearch(uid(), q);
    }

    // ---------- Events ----------

    @GetMapping("/events")
    public Object events(@RequestParam(required = false) EventCategory category,
                         @RequestParam(required = false) String city) {
        return events.list(uid(), category, city);
    }

    @GetMapping("/events/{eventId}")
    public Map<String, Object> eventDetail(@PathVariable String eventId) {
        return events.detail(uid(), events.resolveEventId(eventId));
    }

    @PostMapping("/events/{eventId}/book")
    public Map<String, Object> bookEvent(@PathVariable String eventId, @RequestBody(required = false) Map<String, Object> body) {
        // Defaults to charging from the wallet; a client has to actively send
        // useWallet=false to opt out. This flag previously defaulted to false,
        // so simply omitting the request body booked every paid Road Experience
        // for 0 RWF and skipped the purchase-points award — and "omit the field"
        // is the easiest thing in the world for a crafted request to do.
        // A priced experience is paid unless the caller says otherwise; free
        // events are unaffected because EventService only charges when
        // price > 0.
        boolean useWallet = body == null || !Boolean.FALSE.equals(body.get("useWallet"));
        Long broughtFriendId = body == null || body.get("broughtFriendId") == null
                ? null : Long.valueOf(String.valueOf(body.get("broughtFriendId")));
        return events.book(uid(), events.resolveEventId(eventId), useWallet, broughtFriendId);
    }

    @PostMapping("/events/{eventId}/hold")
    public Map<String, Object> holdSeat(@PathVariable String eventId) {
        // Step 1 of the booking wizard: reserve a seat for 10 minutes before
        // checkout. The capacity check runs under a row-lock on the event so
        // concurrent members cannot both take the last seat.
        return seatHolds.createHold(uid(), events.resolveEventId(eventId));
    }

    @PostMapping("/seat-holds/{holdId}/release")
    public Map<String, Object> releaseSeatHold(@PathVariable Long holdId) {
        seatHolds.releaseHold(uid(), holdId);
        return Map.of("released", true);
    }

    @PostMapping("/events/{eventId}/cancel")
    public Map<String, Object> cancelEvent(@PathVariable String eventId) {
        return events.cancel(uid(), events.resolveEventId(eventId));
    }

    @PostMapping("/events/{eventId}/checkin")
    public Map<String, Object> checkIn(@PathVariable String eventId, @RequestBody Map<String, String> body) {
        return events.checkIn(uid(), events.resolveEventId(eventId), body.get("qr"));
    }

    @GetMapping("/events/mine")
    public Object myEvents() {
        return events.myEvents(uid());
    }
}