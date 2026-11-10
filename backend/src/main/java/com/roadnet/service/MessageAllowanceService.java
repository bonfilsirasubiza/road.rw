package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.exception.ErrorCodes;
import com.roadnet.model.MessageAllowance;
import com.roadnet.model.User;
import com.roadnet.repository.MessageAllowanceRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Server-side FREE message allowance: 10 text messages per calendar day.
 *
 * <h2>Reset boundary</h2>
 * The day boundary is <b>midnight UTC</b>, fixed for every member, no matter
 * where they live. {@link #RESET_ZONE} is the single authority for that choice.
 * A fixed boundary keeps the counter deterministic (one row, one clock, no DST
 * jumps, no per-user timezone that would have to be stored and maintained) and
 * it is the boundary the SQL in {@link #reserve} and the Java in
 * {@link #todayCount} both use, so they can never disagree about which day a
 * message belongs to.
 *
 * <p>Paid tiers (PLUS / GOLD / PLATINUM) skip every line of this logic: no
 * counter is read, no row is written, no prompt is produced.
 *
 * <h2>Why one statement</h2>
 * The reset-if-new-day, increment and limit check must not be three round
 * trips: two concurrent sends could both read {@code count = 9} and both write
 * 10, giving the member an 11th message. So {@link #reserve} issues a SINGLE
 * conditional upsert that evaluates the day boundary and the new count inside
 * the database, under the row lock Postgres takes on conflict. It returns the
 * post-increment count <em>for today</em>.
 *
 * <p>If that count exceeds the limit this method throws, which rolls back the
 * caller's transaction — so the rejected increment disappears together with the
 * message it would have belonged to. Nothing is burned by a message that was
 * never sent.
 */
@Service
public class MessageAllowanceService {

    public static final int MAX_FREE_MESSAGES = 10;

    /**
     * The fixed daily reset: midnight, UTC, identical for every member.
     * Chosen over "midnight in the member's local timezone" so the boundary is
     * one constant instead of data we would have to store per account.
     */
    public static final ZoneOffset RESET_ZONE = ZoneOffset.UTC;

    /**
     * The one and only wording shown when the free allowance is gone for today.
     * Product copy, so it is defined once here rather than rephrased by each
     * caller: the API 429, the composer banner and the in-app notification all
     * render this string verbatim.
     */
    public static final String UPGRADE_DIRECTIVE =
            "You've used your free messages for today — upgrade to keep messaging";

    private final MessageAllowanceRepository allowanceRepository;
    private final PlanAccessService planAccessService;

    @PersistenceContext
    private EntityManager entityManager;

    public MessageAllowanceRepository getAllowanceRepository() {
        return allowanceRepository;
    }

    public MessageAllowanceService(MessageAllowanceRepository allowanceRepository,
                                   PlanAccessService planAccessService) {
        this.allowanceRepository = allowanceRepository;
        this.planAccessService = planAccessService;
    }

    /**
     * True when the member is on a paid plan (PLUS, GOLD or PLATINUM) and is
     * therefore exempt from the free-message cap entirely.
     *
     * <p>Uses {@link PlanAccessService#planRank(User)}, the same gate every other
     * chat entitlement runs through, so a tier can never be "paid" for one
     * feature and "free" for another. {@code SubscriptionExpiryService} drops an
     * expired plan back to {@code FREE}, so an expired subscription stops
     * qualifying here as well.
     */
    public boolean hasQualifyingAccess(User user) {
        return user != null && planAccessService.planRank(user) >= 1;
    }

    /**
     * Messages left today. Paid tiers report {@link Integer#MAX_VALUE} so no
     * caller has to special-case them before doing arithmetic.
     */
    public int remaining(User user) {
        if (hasQualifyingAccess(user)) {
            return Integer.MAX_VALUE;
        }
        MessageAllowance row = allowanceRepository.findById(user.getId()).orElse(null);
        return Math.max(0, MAX_FREE_MESSAGES - todayCount(row));
    }

    /**
     * The instant the counter resets: the next midnight UTC.
     *
     * <p>{@code null} for paid members — they have no window to wait out, and
     * handing them a countdown would imply a limit that does not exist.
     * Serialized with a {@code Z} offset so the browser parses it as UTC rather
     * than as local time.
     */
    public Instant resetAt(User user) {
        if (hasQualifyingAccess(user)) {
            return null;
        }
        return LocalDate.now(RESET_ZONE).plusDays(1).atStartOfDay().toInstant(ZoneOffset.UTC);
    }

    /** The wire shape the chat header, {@code GET /chat/limits} and {@code /me/plan} render. */
    public Map<String, Object> quota(User user) {
        boolean unlimited = hasQualifyingAccess(user);
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("unlimited", unlimited);
        result.put("limit", MAX_FREE_MESSAGES);
        result.put("remaining", unlimited ? -1 : remaining(user));
        result.put("resetAt", resetAt(user));
        result.put("resetBoundary", "UTC_MIDNIGHT");
        result.put("lifetime", false);
        result.put("upgradeDirective", unlimited ? null : UPGRADE_DIRECTIVE);
        return result;
    }

    /** Set to false to lift the cap without deleting the accounting code. */
    private static final boolean FREE_MESSAGE_LIMIT_ENFORCED = true;

    /**
     * Atomically reserves one free message for today.
     *
     * <p>Must be called inside the same transaction that saves the message so
     * the counter and the message commit or roll back together.
     *
     * @return the user's free message count <b>for today</b> after this attempt
     * @throws ApiException 429 {@code MESSAGE_LIMIT} once today's ten are spent
     */
    @Transactional
    public int consumeOne(User user) {
        if (hasQualifyingAccess(user) || !FREE_MESSAGE_LIMIT_ENFORCED) {
            return Integer.MAX_VALUE;
        }
        int usedToday = reserve(user.getId());
        // 10 and below are allowed through (the 10th sends normally); 11+ is
        // where transmission stops. The single upsert already counted this
        // attempt, so throwing rolls the increment back together with the
        // message and today's counter is left untouched by the rejected send.
        if (usedToday > MAX_FREE_MESSAGES) {
            throw new ApiException(
                    UPGRADE_DIRECTIVE,
                    HttpStatus.TOO_MANY_REQUESTS,
                    ErrorCodes.MESSAGE_LIMIT,
                    Map.of(
                            "limit", MAX_FREE_MESSAGES,
                            "remaining", 0,
                            "lifetime", false,
                            "resetAt", String.valueOf(resetAt(user)),
                            "upgradeDirective", UPGRADE_DIRECTIVE));
        }
        return usedToday;
    }

    /** True when this send was the 10th — the last one allowed until tomorrow. */
    public boolean isLastFreeMessage(int usedToday, User user) {
        return !hasQualifyingAccess(user)
                && FREE_MESSAGE_LIMIT_ENFORCED
                && usedToday == MAX_FREE_MESSAGES;
    }

    /**
     * The single conditional upsert: rolls the counter over when the stored day
     * is not today, increments it, and returns today's count. One statement so
     * two concurrent sends cannot both read 9 and both write 10 — Postgres takes
     * the row lock on conflict and the loser re-reads the committed row, so the
     * loser sees 10 and is rejected instead of being handed an 11th message.
     */
    private int reserve(Long userId) {
        Object row = entityManager.createNativeQuery(
                "INSERT INTO message_allowance "
                        + "(user_id, messages_sent, window_start, window_count, created_at, updated_at) "
                        + "VALUES (?, 1, date_trunc('day', now() AT TIME ZONE 'utc'), 1, now(), now()) "
                        + "ON CONFLICT (user_id) DO UPDATE SET "
                        + "messages_sent = message_allowance.messages_sent + 1, "
                        + "window_start = CASE "
                        + "  WHEN message_allowance.window_start IS NULL "
                        + "   OR message_allowance.window_start < date_trunc('day', now() AT TIME ZONE 'utc') "
                        + "  THEN date_trunc('day', now() AT TIME ZONE 'utc') "
                        + "  ELSE message_allowance.window_start END, "
                        + "window_count = CASE "
                        + "  WHEN message_allowance.window_start IS NULL "
                        + "   OR message_allowance.window_start < date_trunc('day', now() AT TIME ZONE 'utc') "
                        + "  THEN 1 "
                        + "  ELSE message_allowance.window_count + 1 END, "
                        + "updated_at = now() "
                        + "RETURNING window_count")
                .setParameter(1, userId)
                .getSingleResult();
        return ((Number) row).intValue();
    }

    /**
     * Messages sent today, reading the row exactly the way {@link #reserve}
     * writes it: a {@code window_start} from a previous UTC day counts as zero
     * even before the next send rolls it over, so the header's countdown and the
     * server's enforcement agree at the boundary.
     */
    private int todayCount(MessageAllowance row) {
        if (row == null || row.getWindowStart() == null) {
            return 0;
        }
        LocalDateTime todayStart = LocalDate.now(RESET_ZONE).atStartOfDay();
        if (row.getWindowStart().isBefore(todayStart)) {
            return 0;
        }
        return row.getWindowCount();
    }
}
