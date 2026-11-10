package com.roadnet.rewards.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.model.enums.SubscriptionTier;
import com.roadnet.model.enums.TransactionStatus;
import com.roadnet.model.enums.VerificationLevel;
import com.roadnet.model.provider.Review;
import com.roadnet.repository.UserRepository;
import com.roadnet.repository.provider.ReviewRepository;
import com.roadnet.rewards.model.BadgeType;
import com.roadnet.rewards.model.Boost;
import com.roadnet.rewards.model.BoostStatus;
import com.roadnet.rewards.model.BoostType;
import com.roadnet.rewards.model.Mission;
import com.roadnet.rewards.model.MissionStatus;
import com.roadnet.rewards.model.PointsAction;
import com.roadnet.rewards.model.PointsTransaction;
import com.roadnet.rewards.model.ReputationBadge;
import com.roadnet.rewards.model.RoadStatus;
import com.roadnet.rewards.model.WalletLedgerEntry;
import com.roadnet.rewards.model.WalletLedgerKind;
import com.roadnet.rewards.repository.BoostRepository;
import com.roadnet.rewards.repository.MissionProgressRepository;
import com.roadnet.rewards.repository.MissionRepository;
import com.roadnet.rewards.repository.PointsTransactionRepository;
import com.roadnet.rewards.repository.ReputationBadgeRepository;
import com.roadnet.rewards.repository.RoadCardInstanceRepository;
import com.roadnet.rewards.repository.WalletLedgerEntryRepository;
import com.roadnet.service.AccessFormulaService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.roadnet.dto.DiscoverCandidate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.ThreadLocalRandom;
import com.roadnet.service.ChatEventService;

/**
 * Road Points / Road Status / Badges / Boosts / Missions / Referrals engine
 * (ROAD-NET-STRATEGY-DOC §3, §5, §6, §10). Wallet + Cards + Events live in
 * {@link CardWalletService} and {@link EventService}.
 */
@Service
public class RewardsCoreService {

    private final UserRepository userRepository;
    private final PointsTransactionRepository pointsRepository;
    private final BoostRepository boostRepository;
    private final MissionRepository missionRepository;
    private final MissionProgressRepository missionProgressRepository;
    private final ReputationBadgeRepository badgeRepository;
    private final ReviewRepository reviewRepository;
    private final RoadCardInstanceRepository cardInstanceRepository;
    private final WalletLedgerEntryRepository walletLedgerRepository;
    private final AccessFormulaService accessFormula;
    private final ChatEventService chatEvents;

    public RewardsCoreService(UserRepository userRepository,
                              PointsTransactionRepository pointsRepository,
                              BoostRepository boostRepository,
                              MissionRepository missionRepository,
                              MissionProgressRepository missionProgressRepository,
                              ReputationBadgeRepository badgeRepository,
                              ReviewRepository reviewRepository,
                              RoadCardInstanceRepository cardInstanceRepository,
                              WalletLedgerEntryRepository walletLedgerRepository,
                              AccessFormulaService accessFormula,
                              ChatEventService chatEvents) {
        this.userRepository = userRepository;
        this.pointsRepository = pointsRepository;
        this.boostRepository = boostRepository;
        this.missionRepository = missionRepository;
        this.missionProgressRepository = missionProgressRepository;
        this.badgeRepository = badgeRepository;
        this.reviewRepository = reviewRepository;
        this.cardInstanceRepository = cardInstanceRepository;
        this.walletLedgerRepository = walletLedgerRepository;
        this.accessFormula = accessFormula;
        this.chatEvents = chatEvents;
    }

    // ---------- Points ----------

    /**
     * Award points; idempotent when a refType+refId is given (same action/ref can never double-award),
     * which enforces anti-gaming for one-time events (profile, verification, match, event attendance…).
     */
    @Transactional
    public PointResult award(Long userId, PointsAction action, String refType, Long refId, int valueOverride, String reason) {
        // Lock the balance row up front so the idempotency check and the balance
        // write are serialized: a concurrent identical award can no longer pass
        // the exists() check and double-insert / lose an increment.
        User user = userRepository.findByIdForUpdate(userId)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
        int value = valueOverride > 0 ? valueOverride : action.getValue();
        if (refType != null && pointsRepository.existsByUser_IdAndActionAndRefTypeAndRefId(userId, action, refType, refId)) {
            return PointResult.skipped(value, user.getPointsBalance());
        }
        return applyPoints(user, action, value, reason, refType, refId);
    }

    @Transactional
    public PointResult award(Long userId, PointsAction action, String refType, Long refId) {
        return award(userId, action, refType, refId, -1, action.getLabel());
    }

    @Transactional
    public PointResult awardOneTime(Long userId, PointsAction action, String reason) {
        return award(userId, action, null, null, -1, reason);
    }

    /** Meaningful interaction is daily-frequency capped per recipient (anti-spam). */
    @Transactional
    public boolean awardDailyMeaningfulInteraction(Long senderId, Long recipientId) {
        boolean recent = pointsRepository.existsByUser_IdAndActionAndRefTypeAndRefIdAndCreatedAtAfter(
                senderId, PointsAction.MEANINGFUL_INTERACTION, "INTRODUCTION_TARGET", recipientId,
                LocalDateTime.now().minusHours(24));
        if (recent) {
            return false;
        }
        award(senderId, PointsAction.MEANINGFUL_INTERACTION, "INTRODUCTION_TARGET", recipientId);
        return true;
    }

    private PointResult applyPoints(User user, PointsAction action, int value, String reason, String refType, Long refId) {
        long before = user.getPointsBalance();
        PointsTransaction txn = new PointsTransaction(user, action, value, reason, refType, refId);
        txn.setStatus(TransactionStatus.COMPLETED);
        pointsRepository.save(txn);
        user.setPointsBalance(before + value);
        userRepository.save(user);
        checkMilestones(user, before, user.getPointsBalance());
        recomputeBadges(user.getId());
        return PointResult.granted(value, user.getPointsBalance());
    }

    /** STRATEGY §5 "Points unlock value" milestones — re-checked on every award crossing. */
    private static final long[] MILESTONES = {100, 250, 500, 1000, 2500};
    private static final String[] MILESTONE_REWARDS = {
            "Free Boost", "24-hour premium discovery", "Event discount",
            "Exclusive experience", "Road VIP experience"};

    private void checkMilestones(User user, long before, long after) {
        boolean saved = false;
        for (int i = 0; i < MILESTONES.length; i++) {
            if (before < MILESTONES[i] && after >= MILESTONES[i]) {
                if (MILESTONES[i] == 100) {
                    grantFreeBoost(user.getId(), BoostType.EARNED);
                } else if (MILESTONES[i] == 250) {
                    user.setPremiumDiscoveryUntil(LocalDateTime.now().plusHours(24));
                    userRepository.save(user);
                    saved = true;
                }
            }
        }
    }

    public List<Map<String, Object>> milestones(Long userId) {
        long points = requireUser(userId).getPointsBalance();
        List<Map<String, Object>> rows = new ArrayList<>();
        for (int i = 0; i < MILESTONES.length; i++) {
            rows.add(Map.of("points", MILESTONES[i], "reward", MILESTONE_REWARDS[i],
                    "reached", points >= MILESTONES[i], "toGo", Math.max(0, MILESTONES[i] - points)));
        }
        return rows;
    }

    @Transactional
    public Map<String, Object> overview(Long userId) {
        User user = requireUser(userId);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("pointsBalance", user.getPointsBalance());
        out.put("roadStatus", statusFor(user));
        out.put("walletBalance", user.getWalletBalance());
        out.put("badges", badges(userId));
        out.put("referralCode", referralCode(userId));
        // Who invited this member (set once at sign-up through a shared ?ref link).
        // Shown back to them as "Referred by …" context; the input form is hidden.
        if (user.getReferredById() != null) {
            out.put("referredById", user.getReferredById());
            userRepository.findById(user.getReferredById())
                    .ifPresent(r -> out.put("referredByName", r.getDisplayName()));
        }
        out.put("activeBoost", activeBoost(userId).orElse(null));
        out.put("milestones", milestones(userId));
        out.put("premiumDiscoveryUntil", user.getPremiumDiscoveryUntil());
        out.put("premiumDiscoveryActive", user.getPremiumDiscoveryUntil() != null
                && user.getPremiumDiscoveryUntil().isAfter(LocalDateTime.now()));
        return out;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> history(Long userId) {
        List<Map<String, Object>> rows = new ArrayList<>();
        for (PointsTransaction t : pointsRepository.findByUser_IdOrderByCreatedAtDesc(userId)) {
            Map<String, Object> r = new LinkedHashMap<>();
            r.put("id", t.getId());
            r.put("action", t.getAction().name());
            r.put("label", t.getAction().getLabel());
            r.put("value", t.getValue());
            r.put("reason", t.getReason());
            r.put("refType", t.getRefType());
            r.put("refId", t.getRefId());
            r.put("status", t.getStatus().name());
            r.put("createdAt", t.getCreatedAt());
            rows.add(r);
        }
        return rows;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> earnRules() {
        List<Map<String, Object>> rows = new ArrayList<>();
        for (PointsAction a : PointsAction.values()) {
            rows.add(Map.of("action", a.name(), "label", a.getLabel(), "value", a.getValue(),
                    "live", a != PointsAction.SUCCESSFUL_DOUBLE_DATE && a != PointsAction.MISSION_COMPLETED));
        }
        return rows;
    }

    // ---------- Road Status ----------

    @Transactional(readOnly = true)
    public Map<String, Object> status(Long userId) {
        return statusFor(requireUser(userId));
    }

    private Map<String, Object> statusFor(User user) {
        long points = user.getPointsBalance();
        RoadStatus current = RoadStatus.forPoints(points);
        RoadStatus next = RoadStatus.next(current);
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("level", current.name());
        m.put("label", current.getLabel());
        m.put("description", current.getDescription());
        m.put("points", points);
        m.put("benefit", benefitFor(current));
        m.put("nextLevel", next == null ? null : next.name());
        m.put("nextLabel", next == null ? null : next.getLabel());
        m.put("nextThreshold", next == null ? null : next.getThreshold());
        m.put("toNext", next == null ? 0 : Math.max(0, next.getThreshold() - points));
        return m;
    }

    /** Road Status benefits (STRATEGY §6) — privileges are informational; economy hooks land in later phases. */
    private String benefitFor(RoadStatus s) {
        switch (s) {
            case EXPLORER: return "Increased discovery";
            case CONNECTOR: return "Additional Boost access";
            case SOCIAL: return "Event discounts";
            case ADVENTURER: return "Premium experiences";
            case INFLUENCER: return "Enhanced referral opportunities";
            case ROAD_STAR: return "VIP events, exclusive experiences, ambassador opportunities";
            default: return "Beginner perks — profile badge and welcome missions";
        }
    }

    // ---------- Badges ----------

    @Transactional(readOnly = true)
    public List<Map<String, Object>> badges(Long userId) {
        List<Map<String, Object>> rows = new ArrayList<>();
        for (ReputationBadge b : badgeRepository.findByUser_IdOrderByBadgeTypeAsc(userId)) {
            rows.add(Map.of("type", b.getBadgeType().name(), "level", b.getLevel()));
        }
        return rows;
    }

    /**
     * Badges for many members in one query, so a Discover page of cards costs a
     * single read instead of one lookup per card. Members with no badges are
     * simply absent from the map.
     */
    @Transactional(readOnly = true)
    public Map<Long, List<DiscoverCandidate.ReputationBadgeView>> badgesFor(Set<Long> userIds) {
        if (userIds == null || userIds.isEmpty()) {
            return Map.of();
        }
        Map<Long, List<DiscoverCandidate.ReputationBadgeView>> byUser = new HashMap<>();
        for (ReputationBadge b : badgeRepository.findByUser_IdIn(userIds)) {
            byUser.computeIfAbsent(b.getUser().getId(), k -> new ArrayList<>())
                    .add(new DiscoverCandidate.ReputationBadgeView(b.getBadgeType().name(), b.getLevel()));
        }
        for (List<DiscoverCandidate.ReputationBadgeView> list : byUser.values()) {
            list.sort(Comparator.comparing(DiscoverCandidate.ReputationBadgeView::type));
        }
        return byUser;
    }

    /**
     * Behavior-based reputation badges (STRATEGY §7). Gentleman → respectful/positive dates;
     * Generous → gifting contribution; Wealth → card collection value. Money contributes but
     * behavior validates — a buyer-only user earns low/zero badges.
     */
    @Transactional
    public void recomputeBadges(Long userId) {
        User user = requireUser(userId);
        long positiveReviews = reviewRepository.findByProviderUserIdOrderByCreatedAtDesc(userId).stream()
                .filter(r -> r.getRating() >= 4).count();
        long sentRwf = cardInstanceRepository.sumAmountBySenderId(userId);
        long receivedCards = cardInstanceRepository.sumAmountByRecipientId(userId);

        upsertBadge(user, BadgeType.GENTLEMAN,
                positiveReviews > 1 ? levelFrom(positiveReviews, 2) : 0);
        upsertBadge(user, BadgeType.GENEROUS, levelFrom(sentRwf, 100_000));
        upsertBadge(user, BadgeType.WEALTH, levelFrom(receivedCards + user.getWalletBalance(), 250_000));

        // Real-time badge push: the member's open socket receives the recomputed
        // set the instant a wallet/card/booking/subscription transaction changes
        // it, so reputation + wealth levels update without a manual refetch.
        chatEvents.sendWs(userId, Map.of("type", "badges", "badges", badges(userId)));
    }

    private int levelFrom(long value, long interval) {
        if (value <= 0) return 0;
        return (int) Math.min(5, 1 + (value - 1) / interval);
    }

    private void upsertBadge(User user, BadgeType type, int level) {
        if (level < 1) {
            badgeRepository.findByUser_IdAndBadgeType(user.getId(), type).ifPresent(badgeRepository::delete);
            return;
        }
        ReputationBadge b = badgeRepository.findByUser_IdAndBadgeType(user.getId(), type)
                .orElseGet(() -> {
                    ReputationBadge nb = new ReputationBadge();
                    nb.setUser(user);
                    nb.setBadgeType(type);
                    return nb;
                });
        b.setLevel(level);
        badgeRepository.save(b);
    }

    // ---------- Boosts ----------

    private static final int BOOST_HOURS = 24;
    /** Purchased / gifted boost price in RWF (STRATEGY §10: boosts monetise visibility; Free is limited). */
    public static final long BOOST_PRICE = 10_000;

    @Transactional
    public Map<String, Object> activateBoost(Long userId, BoostType type) {
        User user = requireUser(userId);
        ensureNoActiveBoost(userId);
        return boostRow(saveBoost(user, type, LocalDateTime.now(), LocalDateTime.now().plusHours(BOOST_HOURS)));
    }

    @Transactional
    public Map<String, Object> purchaseBoost(Long userId) {
        User user = requireUser(userId);
        int allowance = accessFormula.boostAllowance(user.getSubscriptionTier());
        if (allowance > 0) {
            long used = boostRepository.countByUser_IdAndTypeAndStartsAtAfter(
                    userId, BoostType.PURCHASED, LocalDateTime.now().minusDays(7));
            if (used >= allowance) {
                throw new ApiException("Your " + accessFormula.normalize(user.getSubscriptionTier())
                        + " plan allows " + allowance + " purchased Boost(s) per week. Upgrade or earn a Boost (§15).",
                        HttpStatus.FORBIDDEN);
            }
        }
        ensureNoActiveBoost(userId);
        chargeWallet(user, BOOST_PRICE, "Purchased Boost (24h priority visibility)");
        return boostRow(saveBoost(user, BoostType.PURCHASED, LocalDateTime.now(), LocalDateTime.now().plusHours(BOOST_HOURS)));
    }

    /** STRATEGY §10 "Gifted Boost": buy a 24h Boost for another user from your wallet. */
    @Transactional
    public Map<String, Object> giftBoost(Long senderId, Long recipientId) {
        if (senderId.equals(recipientId)) {
            throw new ApiException("You cannot gift a Boost to yourself", HttpStatus.BAD_REQUEST);
        }
        User sender = requireUser(senderId);
        User recipient = requireUser(recipientId);
        if (sender.getWalletBalance() < BOOST_PRICE) {
            throw new ApiException("Insufficient wallet balance (" + sender.getWalletBalance()
                    + " RWF). A gifted Boost costs " + BOOST_PRICE + " RWF.", HttpStatus.BAD_REQUEST);
        }
        chargeWallet(sender, BOOST_PRICE, "Boost gifted to " + recipient.getDisplayName());
        grantFreeBoost(recipientId, BoostType.GIFTED);
        return Map.of("giftedTo", recipient.getDisplayName(), "recipientId", recipient.getId());
    }

    private void chargeWallet(User user, long amount, String description) {
        user.setWalletBalance(user.getWalletBalance() - amount);
        userRepository.save(user);
        WalletLedgerEntry e = new WalletLedgerEntry(user, -amount, user.getWalletBalance(),
                WalletLedgerKind.REDEMPTION, description);
        e.setStatus(TransactionStatus.COMPLETED);
        walletLedgerRepository.save(e);
        recomputeBadges(user.getId());
    }

    /**
     * Contribution-granted boost (STRATEGY §10 "Earned": Generosity). Never overrides an active boost;
     * called only once a measurable contribution threshold is crossed.
     */
    @Transactional
    public void grantFreeBoost(Long userId, BoostType type) {
        User user = requireUser(userId);
        if (boostRepository.findByUser_IdAndStatusOrderByStartsAtDesc(userId, BoostStatus.ACTIVE).stream()
                .anyMatch(b -> b.getEndsAt().isAfter(LocalDateTime.now()))) {
            return;
        }
        boostRepository.save(saveBoost(user, type, LocalDateTime.now(), LocalDateTime.now().plusHours(BOOST_HOURS)));
    }

    private void ensureNoActiveBoost(Long userId) {
        Optional<Boost> existing = boostRepository.findByUser_IdAndStatusOrderByStartsAtDesc(userId, BoostStatus.ACTIVE)
                .stream().filter(b -> b.getEndsAt().isAfter(LocalDateTime.now())).findFirst();
        if (existing.isPresent()) {
            throw new ApiException("You already have an active Boost (until " + existing.get().getEndsAt() + ")", HttpStatus.CONFLICT);
        }
    }

    private Boost saveBoost(User user, BoostType type, LocalDateTime starts, LocalDateTime ends) {
        Boost boost = new Boost();
        boost.setUser(user);
        boost.setType(type);
        boost.setStartsAt(starts);
        boost.setEndsAt(ends);
        boost.setStatus(BoostStatus.ACTIVE);
        return boostRepository.save(boost);
    }

    private Map<String, Object> boostRow(Boost b) {
        return Map.of("boostId", b.getId(), "type", b.getType().name(),
                "startsAt", b.getStartsAt(), "endsAt", b.getEndsAt());
    }

    @Transactional(readOnly = true)
    public Optional<Map<String, Object>> activeBoost(Long userId) {
        List<Boost> boosts = boostRepository.findByUser_IdAndStatusOrderByStartsAtDesc(userId, BoostStatus.ACTIVE);
        for (Boost b : boosts) {
            if (b.getEndsAt().isAfter(LocalDateTime.now())) {
                return Optional.of(Map.of("boostId", b.getId(), "type", b.getType().name(),
                        "startsAt", b.getStartsAt(), "endsAt", b.getEndsAt()));
            }
        }
        return Optional.empty();
    }

    // ---------- Missions ----------

    @Transactional(readOnly = true)
    public List<Map<String, Object>> missions(Long userId) {
        List<Map<String, Object>> rows = new ArrayList<>();
        for (Mission m : missionRepository.findByStatusOrderByIdAsc(MissionStatus.ACTIVE)) {
            Map<String, Object> r = new LinkedHashMap<>();
            r.put("id", m.getId());
            r.put("missionKey", m.getMissionKey());
            r.put("title", m.getTitle());
            r.put("description", m.getDescription());
            r.put("points", m.getPoints());
            r.put("type", m.getType().name());
            boolean completed = missionProgressRepository.findByUser_IdAndMission_Id(userId, m.getId())
                    .map(p -> p.isCompleted()).orElse(false);
            r.put("completed", completed);
            rows.add(r);
        }
        return rows;
    }

    @Transactional
    public Map<String, Object> claimMission(Long userId, Long missionId) {
        User user = requireUser(userId);
        Mission mission = missionRepository.findById(missionId)
                .orElseThrow(() -> new ApiException("Mission not found", HttpStatus.NOT_FOUND));
        var progress = missionProgressRepository.findByUser_IdAndMission_Id(userId, missionId);
        if (progress.isPresent() && progress.get().isCompleted()) {
            throw new ApiException("Mission already claimed", HttpStatus.CONFLICT);
        }
        var p = progress.orElseGet(() -> {
            com.roadnet.rewards.model.MissionProgress np = new com.roadnet.rewards.model.MissionProgress();
            np.setUser(user);
            np.setMission(mission);
            return np;
        });
        p.setProgress(1);
        p.setCompleted(true);
        p.setCompletedAt(LocalDateTime.now());
        missionProgressRepository.save(p);
        PointResult r = award(userId, PointsAction.MISSION_COMPLETED, "MISSION", missionId, mission.getPoints(),
                "Road mission: " + mission.getTitle());
        return Map.of("missionId", missionId, "awarded", r.awarded, "balance", user.getPointsBalance());
    }

    // ---------- Operator bonus ----------

    /**
     * Operator-issued points adjustment (STRATEGY §14) — grants points through
     * the normal award pipeline so milestones/reputation react exactly as if the
     * points were earned organically.
     */
    @Transactional
    public Map<String, Object> bonusPoints(Long userId, long amount, String reason) {
        if (amount <= 0 || amount > 10_000) {
            throw new ApiException("Bonus amount must be between 1 and 10,000", HttpStatus.BAD_REQUEST);
        }
        requireUser(userId);
        PointResult r = award(userId, PointsAction.MISSION_COMPLETED, "ADMIN_BONUS", System.nanoTime(), (int) amount,
                reason == null || reason.isBlank() ? "Operator bonus" : reason);
        return Map.of("awarded", r.awarded, "balance", requireUser(userId).getPointsBalance());
    }

    // ---------- Referrals ----------

    @Transactional
    public String referralCode(Long userId) {
        User user = requireUser(userId);
        if (user.getReferralCode() == null || user.getReferralCode().isBlank()) {
            user.setReferralCode(generateCode());
            userRepository.save(user);
        }
        return user.getReferralCode();
    }

    @Transactional
    public Map<String, Object> applyReferral(Long userId, String code) {
        User user = requireUser(userId);
        String c = code == null ? "" : code.trim().toUpperCase();
        if (user.getReferredById() != null) {
            throw new ApiException("This account already has a referrer", HttpStatus.BAD_REQUEST);
        }
        if (c.isBlank()) {
            throw new ApiException("Referral code is required", HttpStatus.BAD_REQUEST);
        }
        User referrer = userRepository.findFirstByReferralCode(c)
                .orElseThrow(() -> new ApiException("Invalid referral code", HttpStatus.NOT_FOUND));
        if (referrer.getId().equals(userId)) {
            throw new ApiException("You cannot refer yourself", HttpStatus.BAD_REQUEST);
        }
        user.setReferredById(referrer.getId());
        userRepository.save(user);
        return Map.of("referredBy", referrer.getDisplayName(), "referrerId", referrer.getId());
    }

    /**
     * Public, read-only view of who a shared link code belongs to.
     *
     * <p>Called when someone opens the app through {@code ?ref=...} *before* they
     * have an account, so it must work unauthenticated (served under
     * {@code /api/public/**}). Deliberately limited to what an invitee needs to
     * recognise the person who invited them: no email, no wallet balance, no
     * points balance, no contact details.
     */
    @Transactional(readOnly = true)
    public Map<String, Object> publicReferralLookup(String rawCode) {
        Map<String, Object> out = new java.util.LinkedHashMap<>();
        String c = rawCode == null ? "" : rawCode.trim().toUpperCase();
        if (c.isBlank()) {
            out.put("valid", false);
            out.put("code", null);
            return out;
        }
        User referrer = userRepository.findFirstByReferralCode(c).orElse(null);
        if (referrer == null) {
            out.put("valid", false);
            out.put("code", c);
            return out;
        }
        out.put("valid", true);
        out.put("code", c);
        out.put("displayName", referrer.getDisplayName());
        out.put("city", referrer.getCity());
        out.put("profession", referrer.getProfession());
        out.put("profileImage", referrer.shouldHidePhotos() ? null : referrer.getProfileImage());
        out.put("verified", referrer.isVerified());
        return out;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> referralSummary(Long userId) {
        User user = requireUser(userId);
        List<User> invited = userRepository.findByReferredById(userId);
        long verified = invited.stream().filter(u -> u.getVerificationLevel() != null
                && u.getVerificationLevel() != VerificationLevel.EMAIL).count();
        long paying = invited.stream()
                .filter(u -> u.getSubscriptionTier() != null && u.getSubscriptionTier().ordinal() > SubscriptionTier.FREE.ordinal())
                .count();
        return Map.of(
                "code", referralCode(userId),
                "invited", invited.size(),
                "verified", verified,
                "paying", paying,
                "rules", List.of(
                        Map.of("stage", "identity verification", "points", 15),
                        Map.of("stage", "paying subscription", "points", 50)));
    }

    /** Referrer earns +15 once a referred user completes identity verification. */
    @Transactional
    public void referrerIdentityCredit(Long referredUserId) {
        User referred = requireUser(referredUserId);
        if (referred.getReferredById() == null) return;
        ReferralGrant g = grantOnce(referred.getReferredById(), PointsAction.REFERRAL_VERIFIED_FRIEND,
                referredUserId, 15, "Referred user verified identity");
        if (g != null) {
            referrerUpdates(referredUserId);
        }
    }

    /** Referrer earns +50 once a referred user subscribes Plus/Premium. */
    @Transactional
    public void referrerPayingCredit(Long referredUserId) {
        User referred = requireUser(referredUserId);
        if (referred.getReferredById() == null) return;
        grantOnce(referred.getReferredById(), PointsAction.REFERRAL_PAYING_USER, referredUserId, 50,
                "Referred user became a paying subscriber");
    }

    private ReferralGrant grantOnce(Long referrerId, PointsAction action, Long referredUserId, int value, String reason) {
        User referrer = userRepository.findByIdForUpdate(referrerId)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
        if (pointsRepository.existsByUser_IdAndActionAndRefTypeAndRefId(referrerId, action, "REFERRED_USER", referredUserId)) {
            return null;
        }
        applyPoints(referrer, action, value, reason, "REFERRED_USER", referredUserId);
        return new ReferralGrant();
    }

    private void referrerUpdates(Long referredUserId) {
        User referred = requireUser(referredUserId);
        if (referred.getReferredById() != null) {
            recomputeBadges(referred.getReferredById());
        }
    }

    private String generateCode() {
        String chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < 8; i++) {
            sb.append(chars.charAt(ThreadLocalRandom.current().nextInt(chars.length())));
        }
        return sb.toString();
    }

    private User requireUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
    }

    public static class PointResult {
        public boolean awarded;
        public int value;
        public long balance;

        private static PointResult granted(int value, long balance) {
            PointResult r = new PointResult();
            r.awarded = true;
            r.value = value;
            r.balance = balance;
            return r;
        }

        private static PointResult skipped(int value, long balance) {
            PointResult r = new PointResult();
            r.awarded = false;
            r.value = value;
            r.balance = balance;
            return r;
        }
    }

    private static class ReferralGrant {
    }
}