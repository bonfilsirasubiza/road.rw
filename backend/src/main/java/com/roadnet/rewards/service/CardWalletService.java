package com.roadnet.rewards.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.model.enums.TransactionStatus;
import com.roadnet.repository.UserRepository;
import com.roadnet.rewards.model.CardCategory;
import com.roadnet.rewards.model.CardInstanceStatus;
import com.roadnet.rewards.model.PointsAction;
import com.roadnet.rewards.model.BoostType;
import com.roadnet.rewards.model.RoadCard;
import com.roadnet.rewards.model.RoadCardInstance;
import com.roadnet.rewards.model.WalletLedgerEntry;
import com.roadnet.rewards.model.WalletLedgerKind;
import com.roadnet.rewards.repository.RoadCardInstanceRepository;
import com.roadnet.rewards.repository.RoadCardRepository;
import com.roadnet.rewards.repository.WalletLedgerEntryRepository;
import com.roadnet.service.AccessFormulaService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Road Wallet + Road Cards (ROAD-NET-STRATEGY-DOC §3, §7).
 * Wallet is real monetary value (RWF) — model or loyalty vouchers, never conflated with Road Points.
 */
@Service
public class CardWalletService {

    private final UserRepository userRepository;
    private final RoadCardRepository cardRepository;
    private final RoadCardInstanceRepository instanceRepository;
    private final WalletLedgerEntryRepository ledgerRepository;
    private final RewardsCoreService core;
    private final AccessFormulaService accessFormula;

    public CardWalletService(UserRepository userRepository,
                             RoadCardRepository cardRepository,
                             RoadCardInstanceRepository instanceRepository,
                             WalletLedgerEntryRepository ledgerRepository,
                             RewardsCoreService core,
                             AccessFormulaService accessFormula) {
        this.userRepository = userRepository;
        this.cardRepository = cardRepository;
        this.instanceRepository = instanceRepository;
        this.ledgerRepository = ledgerRepository;
        this.core = core;
        this.accessFormula = accessFormula;
    }

    // ---------- Wallet ----------

    @Transactional(readOnly = true)
    public Map<String, Object> overview(Long userId) {
        User user = requireUser(userId);
        List<Map<String, Object>> ledger = new ArrayList<>();
        for (WalletLedgerEntry e : ledgerRepository.findByUser_IdOrderByCreatedAtDesc(userId)) {
            Map<String, Object> r = new LinkedHashMap<>();
            r.put("id", e.getId());
            r.put("delta", e.getDelta());
            r.put("balance", e.getBalance());
            r.put("kind", e.getKind().name());
            r.put("description", e.getDescription());
            r.put("status", e.getStatus().name());
            r.put("createdAt", e.getCreatedAt());
            ledger.add(r);
        }
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("balance", user.getWalletBalance());
        out.put("ledger", ledger);
        out.put("sentCount", instanceRepository.countBySender_Id(userId));
        out.put("sentValue", instanceRepository.sumAmountBySenderId(userId));
        out.put("receivedValue", instanceRepository.sumAmountByRecipientId(userId));
        return out;
    }

    /** Mock top-up (no PSP integration) — funds the wallet in development. */
    @Transactional
    public Map<String, Object> topUp(Long userId, long amountRwf) {
        if (amountRwf <= 0) {
            throw new ApiException("Amount must be positive", HttpStatus.BAD_REQUEST);
        }
        writeLedger(userId, amountRwf, WalletLedgerKind.TOP_UP, "Wallet top-up (RWF " + amountRwf + ")");
        return Map.of("balance", requireUser(userId).getWalletBalance());
    }

    /**
     * Atomic wallet debit for a paid action (e.g. wallet-charged Likes).
     * Fails with HTTP 402 when the balance cannot cover the amount and writes
     * nothing — {@code writeLedger} and this check share the caller's transaction.
     */
    @Transactional
    public long charge(Long userId, long amountRwf, String description) {
        if (amountRwf <= 0) {
            throw new ApiException("Amount must be positive", HttpStatus.BAD_REQUEST);
        }
        User user = requireUser(userId);
        if (user.getWalletBalance() < amountRwf) {
            throw new ApiException(
                    "Insufficient wallet balance. Top up your wallet to keep sending Likes.",
                    HttpStatus.PAYMENT_REQUIRED);
        }
        writeLedger(userId, -amountRwf, WalletLedgerKind.PROFILE_LIKE, description);
        return user.getWalletBalance();
    }

    private void writeLedger(Long userId, long delta, WalletLedgerKind kind, String description) {
        User user = requireUser(userId);
        user.setWalletBalance(user.getWalletBalance() + delta);
        userRepository.save(user);
        WalletLedgerEntry e = new WalletLedgerEntry(user, delta, user.getWalletBalance(), kind, description);
        e.setStatus(TransactionStatus.COMPLETED);
        ledgerRepository.save(e);
        core.recomputeBadges(userId);
    }

    // ---------- Road Cards catalogue ----------

    @Transactional(readOnly = true)
    public List<Map<String, Object>> catalogue(CardCategory category) {
        List<RoadCard> cards = category == null
                ? cardRepository.findByActiveTrueOrderByCategoryAscDenominationAsc()
                : cardRepository.findByCategoryOrderByDenominationAsc(category);
        if (category == null) {
            // Category enum name is not the browsing order: Social, Relationship,
            // Tickets, Life, Premium. Denominations stay ascending within a catalogue.
            cards = new ArrayList<>(cards);
            cards.sort(java.util.Comparator
                    .comparingInt((RoadCard c) -> c.getCategory().getDisplayOrder())
                    .thenComparingLong(RoadCard::getDenomination));
        }
        List<Map<String, Object>> rows = new ArrayList<>();
        for (RoadCard c : cards) {
            rows.add(cardRow(c));
        }
        return rows;
    }

    /** Catalogue tabs in display order, so the client never has to sort them itself. */
    @Transactional(readOnly = true)
    public List<Map<String, Object>> catalogueTabs() {
        List<Map<String, Object>> tabs = new ArrayList<>();
        List<CardCategory> ordered = new ArrayList<>(List.of(CardCategory.values()));
        ordered.sort(java.util.Comparator.comparingInt(CardCategory::getDisplayOrder));
        for (CardCategory c : ordered) {
            Map<String, Object> tab = new LinkedHashMap<>();
            tab.put("category", c.name());
            tab.put("label", c.getLabel());
            tab.put("displayOrder", c.getDisplayOrder());
            tab.put("count", cardRepository.countByActiveTrueAndCategory(c));
            tabs.add(tab);
        }
        return tabs;
    }

    private Map<String, Object> cardRow(RoadCard c) {
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("id", c.getId());
        r.put("category", c.getCategory().name());
        r.put("categoryLabel", c.getCategory().getLabel());
        r.put("denomination", c.getDenomination());
        r.put("currency", c.getCurrency());
        r.put("title", c.getTitle());
        r.put("description", c.getDescription());
        r.put("appliesTo", c.getAppliesTo());
        r.put("durationMonths", c.getDurationMonths());
        if (c.isLimitedEdition()) {
            long issued = instanceRepository.countByCard_Id(c.getId());
            r.put("limitedEdition", true);
            r.put("totalIssue", c.getTotalIssue());
            r.put("issued", issued);
            r.put("soldOut", issued >= c.getTotalIssue());
        }
        return r;
    }

    // ---------- Send / Accept / Withdraw ----------

    @Transactional
    public Map<String, Object> send(Long senderId, Long cardId, Long recipientId, String message) {
        User sender = requireUser(senderId);
        if (recipientId.equals(senderId)) {
            throw new ApiException("You cannot send a Road Card to yourself", HttpStatus.BAD_REQUEST);
        }
        User recipient = requireUser(recipientId);
        RoadCard card = cardRepository.findById(cardId)
                .filter(RoadCard::isActive)
                .orElseThrow(() -> new ApiException("Card not available", HttpStatus.NOT_FOUND));
        if (card.getCategory() == CardCategory.PREMIUM) {
            accessFormula.require(accessFormula.premiumCards(sender.getSubscriptionTier()),
                    "Premium Road Cards (Plus and above)");
        }
        if (card.isLimitedEdition()) {
            long issued = instanceRepository.countByCard_Id(cardId);
            if (issued >= card.getTotalIssue()) {
                throw new ApiException("This limited-edition card is sold out (issued " + issued + "/" + card.getTotalIssue() + ")",
                        HttpStatus.CONFLICT);
            }
        }
        long amount = card.getDenomination();
        if (sender.getWalletBalance() < amount) {
            throw new ApiException("Insufficient wallet balance. Please top up before sending a Road Card.", HttpStatus.BAD_REQUEST);
        }
        sender.setWalletBalance(sender.getWalletBalance() - amount);
        userRepository.save(sender);

        WalletLedgerEntry debit = new WalletLedgerEntry(sender, -amount, sender.getWalletBalance(),
                WalletLedgerKind.CARD_SENT, "Road Card '" + card.getTitle() + "' sent to " + recipient.getDisplayName());
        debit.setStatus(TransactionStatus.COMPLETED);
        ledgerRepository.save(debit);

        // 25% of the gift value is retained by the platform as a service fee.
        // The sender still pays the full amount; the recipient is credited the net.
        long platformFee = feeFor(amount, GIFT_PLATFORM_FEE_PERCENT);
        long netAmount = amount - platformFee;

        RoadCardInstance instance = new RoadCardInstance();
        instance.setSender(sender);
        instance.setRecipient(recipient);
        instance.setCard(card);
        instance.setAmount(amount);
        instance.setPlatformFee(platformFee);
        instance.setNetAmount(netAmount);
        instance.setCurrency(card.getCurrency());
        instance.setMessage(message);
        instance.setStatus(CardInstanceStatus.SENT);
        instanceRepository.save(instance);

        core.award(senderId, PointsAction.CARD_SENT, "CARD", instance.getId());

        long sentAfter = instanceRepository.sumAmountBySenderId(senderId);
        if (sentAfter - amount < GENEROSITY_BOOST_CROSS && sentAfter >= GENEROSITY_BOOST_CROSS) {
            core.grantFreeBoost(senderId, BoostType.GENEROSITY);
        }

        core.recomputeBadges(senderId);
        core.recomputeBadges(recipientId);
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("instanceId", instance.getId());
        result.put("balance", sender.getWalletBalance());
        result.put("amount", amount);
        result.put("platformFee", platformFee);
        result.put("netAmount", netAmount);
        return result;
    }

    /** Platform-retained percentage on a gifted Road Card. */
    public static final int GIFT_PLATFORM_FEE_PERCENT = 25;

    /** System account that accumulates retained platform fees. */
    public static final String TREASURY_EMAIL = "treasury@roadnet.local";

    private static final org.slf4j.Logger log =
            org.slf4j.LoggerFactory.getLogger(CardWalletService.class);

    /**
     * Fee split using integer arithmetic. The remainder (if any) stays with the
     * platform so the fee and net always sum back to the gross amount exactly.
     */
    static long feeFor(long gross, int percent) {
        return (gross * percent) / 100;
    }

    /** Sending this much card value (STRATEGY §7 "I give, I get") unlocks a free Generosity boost. */
    private static final long GENEROSITY_BOOST_CROSS = 25_000;

    @Transactional
    public Map<String, Object> accept(Long recipientId, Long instanceId) {
        RoadCardInstance i = instanceRepository.findById(instanceId)
                .orElseThrow(() -> new ApiException("Card not found", HttpStatus.NOT_FOUND));
        if (!i.getRecipient().getId().equals(recipientId)) {
            throw new ApiException("Only the intended recipient can accept this card", HttpStatus.FORBIDDEN);
        }
        if (i.getStatus() != CardInstanceStatus.SENT) {
            throw new ApiException("Card is no longer pending", HttpStatus.CONFLICT);
        }
        User recipient = requireUser(recipientId);
        i.setStatus(CardInstanceStatus.ACCEPTED);
        instanceRepository.save(i);

        // Credit the net amount only; the platform fee is retained, never paid out.
        // Rows created before the fee existed have netAmount == 0, so fall back to
        // the full amount rather than crediting nothing.
        long credit = i.getNetAmount() > 0 ? i.getNetAmount() : i.getAmount();
        long fee = i.getPlatformFee() > 0 ? i.getPlatformFee() : (i.getAmount() - credit);

        recipient.setWalletBalance(recipient.getWalletBalance() + credit);
        userRepository.save(recipient);
        WalletLedgerEntry entry = new WalletLedgerEntry(recipient, credit, recipient.getWalletBalance(),
                WalletLedgerKind.CARD_RECEIVED, "Road Card accepted from " + i.getSender().getDisplayName());
        entry.setStatus(TransactionStatus.COMPLETED);
        ledgerRepository.save(entry);

        if (fee > 0) {
            recordPlatformFee(fee, "Road Card '" + i.getCard().getTitle()
                    + "' gifted to " + recipient.getDisplayName());
        }

        core.recomputeBadges(recipientId);
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("balance", recipient.getWalletBalance());
        result.put("credited", credit);
        result.put("platformFee", fee);
        return result;
    }

    /**
     * Books the platform-retained share against a designated treasury user so the
     * fee is auditable rather than silently disappearing from the ledger.
     */
    private void recordPlatformFee(long fee, String description) {
        User treasury = treasuryAccount();
        if (treasury == null) {
            log.warn("Road Card platform fee of {} not booked: no treasury account configured", fee);
            return;
        }
        treasury.setWalletBalance(treasury.getWalletBalance() + fee);
        userRepository.save(treasury);
        WalletLedgerEntry entry = new WalletLedgerEntry(treasury, fee, treasury.getWalletBalance(),
                WalletLedgerKind.PLATFORM_FEE_EARNED, description);
        entry.setStatus(TransactionStatus.COMPLETED);
        ledgerRepository.save(entry);
    }

    /** Dedicated system account that accumulates platform fees, or null if absent. */
    private User treasuryAccount() {
        return userRepository.findByEmail(TREASURY_EMAIL).orElse(null);
    }

    @Transactional
    public Map<String, Object> withdraw(Long senderId, Long instanceId) {
        RoadCardInstance i = instanceRepository.findById(instanceId)
                .orElseThrow(() -> new ApiException("Card not found", HttpStatus.NOT_FOUND));
        if (!i.getSender().getId().equals(senderId)) {
            throw new ApiException("Only the sender can withdraw this card", HttpStatus.FORBIDDEN);
        }
        if (i.getStatus() != CardInstanceStatus.SENT) {
            throw new ApiException("Card is no longer withdrawable", HttpStatus.CONFLICT);
        }
        i.setStatus(CardInstanceStatus.WITHDRAWN);
        instanceRepository.save(i);
        User sender = requireUser(senderId);
        // Unaccepted gifts are never charged a platform fee, so refund in full.
        sender.setWalletBalance(sender.getWalletBalance() + i.getAmount());
        userRepository.save(sender);
        WalletLedgerEntry credit = new WalletLedgerEntry(sender, i.getAmount(), sender.getWalletBalance(),
                WalletLedgerKind.REFUND, "Road Card withdrawal (not accepted)");
        credit.setStatus(TransactionStatus.COMPLETED);
        ledgerRepository.save(credit);
        core.recomputeBadges(senderId);
        return Map.of("balance", sender.getWalletBalance(), "refunded", i.getAmount());
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> sent(Long senderId) {
        return rows(instanceRepository.findBySender_IdOrderByCreatedAtDesc(senderId), false);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> received(Long recipientId) {
        return rows(instanceRepository.findByRecipient_IdAndStatusOrderByCreatedAtDesc(
                recipientId, CardInstanceStatus.SENT), true);
    }

    private List<Map<String, Object>> rows(List<RoadCardInstance> list, boolean incoming) {
        List<Map<String, Object>> rows = new ArrayList<>();
        for (RoadCardInstance i : list) {
            Map<String, Object> r = new LinkedHashMap<>();
            r.put("id", i.getId());
            r.put("cardTitle", i.getCard().getTitle());
            r.put("category", i.getCard().getCategory().name());
            r.put("amount", i.getAmount());
            r.put("platformFee", i.getPlatformFee());
            // Fall back to the full amount for rows created before the fee existed.
            r.put("netAmount", i.getNetAmount() > 0 ? i.getNetAmount() : i.getAmount());
            r.put("currency", i.getCurrency());
            r.put("message", i.getMessage());
            r.put("status", i.getStatus().name());
            r.put("createdAt", i.getCreatedAt());
            r.put("direction", incoming ? i.getSender().getDisplayName() : i.getRecipient().getDisplayName());
            rows.add(r);
        }
        return rows;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> recipientSearch(Long currentUserId, String q) {
        String term = q == null ? "" : q.trim();
        List<Map<String, Object>> rows = new ArrayList<>();
        if (term.isBlank()) {
            return rows;
        }
        for (User u : userRepository.findTop6ByUsernameContainingIgnoreCase(term)) {
            addIfMissing(rows, userRow(u, currentUserId));
        }
        for (User u : userRepository.findTop6ByDisplayNameContainingIgnoreCase(term)) {
            addIfMissing(rows, userRow(u, currentUserId));
        }
        return rows;
    }

    private Map<String, Object> userRow(User u, Long currentUserId) {
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("id", u.getId());
        r.put("displayName", u.getDisplayName());
        r.put("username", u.getUsername());
        r.put("self", u.getId().equals(currentUserId));
        return r;
    }

    private void addIfMissing(List<Map<String, Object>> rows, Map<String, Object> row) {
        if (rows.stream().noneMatch(r -> r.get("id").equals(row.get("id")))) {
            rows.add(row);
        }
    }

    private User requireUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
    }
}