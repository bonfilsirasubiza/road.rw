package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.MessageAllowance;
import com.roadnet.model.User;
import com.roadnet.model.enums.SubscriptionTier;
import com.roadnet.repository.MessageAllowanceRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.Query;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * The free-plan daily message window: 10 messages, resetting at midnight UTC.
 *
 * <p>The property that matters is not only "the eleventh message is rejected"
 * but that a rejected send leaves the day's counter untouched. The increment
 * and the limit check happen inside one conditional upsert, and the rejection
 * is a throw inside the caller's transaction — so the refused increment is
 * rolled back with the message it would have belonged to.
 *
 * <p>The other property is the boundary: a row written yesterday must read as a
 * full allowance even before the next send rolls it over, and {@code resetAt}
 * must point at the next UTC midnight in a form the browser parses as UTC.
 */
class MessageAllowanceServiceTest {

    private MessageAllowanceRepository repository;
    private PlanAccessService planAccessService;
    private EntityManager entityManager;
    private Query query;
    private MessageAllowanceService service;

    @BeforeEach
    void setUp() {
        repository = mock(MessageAllowanceRepository.class);
        entityManager = mock(EntityManager.class);
        query = mock(Query.class);
        planAccessService = mock(PlanAccessService.class);
        when(entityManager.createNativeQuery(anyString())).thenReturn(query);
        when(query.setParameter(anyInt(), any())).thenReturn(query);
        when(planAccessService.planRank(any())).thenAnswer(inv -> rankOf(inv.getArgument(0)));
        service = newService();
    }

    private MessageAllowanceService newService() {
        MessageAllowanceService fresh = new MessageAllowanceService(repository, planAccessService);
        // The service injects EntityManager by field, so set it the way Spring does.
        org.springframework.test.util.ReflectionTestUtils.setField(fresh, "entityManager", entityManager);
        return fresh;
    }

    /** Mirrors PlanAccessService.planRank without dragging the access formula in. */
    private int rankOf(User user) {
        SubscriptionTier tier = user == null ? null : user.getSubscriptionTier();
        if (tier == null) return 0;
        return switch (tier) {
            case PLUS -> 1;
            case GOLD -> 2;
            case PLATINUM, PREMIUM -> 3;
            case FREE -> 0;
        };
    }

    private User freeMember() {
        return userWithTier(SubscriptionTier.FREE);
    }

    private User userWithTier(SubscriptionTier tier) {
        User u = new User();
        u.setId(7L);
        u.setEmail("member@example.com");
        u.setVerified(true);
        u.setSubscriptionTier(tier);
        return u;
    }

    /** The upsert's RETURNING value: the count for today, after this attempt. */
    private void upsertReturns(int usedToday) {
        when(query.getSingleResult()).thenReturn(usedToday);
    }

    /** A row whose window_start sits inside the current UTC day. */
    private MessageAllowance rowForToday(int count) {
        MessageAllowance row = new MessageAllowance(7L, count);
        row.setWindowCount(count);
        row.setWindowStart(LocalDate.now(ZoneOffset.UTC).atTime(9, 0));
        return row;
    }

    @Test
    @DisplayName("the eleventh message of the day is rejected with MESSAGE_LIMIT")
    void blocksEleventhMessage() {
        upsertReturns(MessageAllowanceService.MAX_FREE_MESSAGES + 1);

        ApiException ex = assertThrows(ApiException.class, () -> service.consumeOne(freeMember()));

        assertEquals(429, ex.getStatus().value());
        assertEquals("MESSAGE_LIMIT", ex.getCode());
        assertEquals(MessageAllowanceService.UPGRADE_DIRECTIVE, ex.getMessage());
    }

    @Test
    @DisplayName("the rejected send carries the numbers the UI needs to block and to unlock")
    void rejectionCarriesRetryDetails() {
        upsertReturns(11);

        ApiException ex = assertThrows(ApiException.class, () -> service.consumeOne(freeMember()));

        assertEquals(10, ex.getDetails().get("limit"));
        assertEquals(0, ex.getDetails().get("remaining"));
        assertNotNull(ex.getDetails().get("resetAt"), "the chat header needs a reset time");
        assertEquals(MessageAllowanceService.UPGRADE_DIRECTIVE, ex.getDetails().get("upgradeDirective"));
    }

    @Test
    @DisplayName("the upgrade copy is the product wording, verbatim")
    void upgradeCopyIsExact() {
        assertEquals("You've used your free messages for today — upgrade to keep messaging",
                MessageAllowanceService.UPGRADE_DIRECTIVE);
    }

    @Test
    @DisplayName("a paid member never touches the counter, for any of the three tiers")
    void paidMembersSkipTheCounter() {
        for (SubscriptionTier tier : new SubscriptionTier[]{
                SubscriptionTier.PLUS, SubscriptionTier.GOLD, SubscriptionTier.PLATINUM}) {
            MessageAllowanceService fresh = newService();
            User member = userWithTier(tier);

            assertTrue(fresh.hasQualifyingAccess(member), tier + " should be unlimited");
            assertEquals(Integer.MAX_VALUE, fresh.consumeOne(member));
            assertEquals(Integer.MAX_VALUE, fresh.remaining(member),
                    tier + " should report no countable remainder");
            // The wire shape is -1, so the client can render "unlimited"
            // without special-casing Integer.MAX_VALUE.
            assertEquals(-1, fresh.quota(member).get("remaining"), tier + " quota");
            assertNull(fresh.quota(member).get("upgradeDirective"),
                    tier + " must never be shown an upgrade prompt");
            assertNull(fresh.resetAt(member), tier + " has no window to wait out");
        }
        verify(entityManager, never()).createNativeQuery(anyString());
    }

    @Test
    @DisplayName("the tenth message is allowed")
    void allowsTenthMessage() {
        upsertReturns(MessageAllowanceService.MAX_FREE_MESSAGES);

        assertEquals(MessageAllowanceService.MAX_FREE_MESSAGES, service.consumeOne(freeMember()));
    }

    @Test
    @DisplayName("quota reports what is left and when the day rolls over")
    void quotaCarriesRemainingAndReset() {
        when(repository.findById(7L)).thenReturn(Optional.of(rowForToday(6)));

        Map<String, Object> quota = service.quota(freeMember());

        assertEquals(false, quota.get("unlimited"));
        assertEquals(10, quota.get("limit"));
        assertEquals(4, quota.get("remaining"));
        assertEquals(false, quota.get("lifetime"));
        assertEquals("UTC_MIDNIGHT", quota.get("resetBoundary"));
        assertNotNull(quota.get("resetAt"), "a countdown needs a reset time");
    }

    @Test
    @DisplayName("resetAt is the next midnight UTC, parsed as UTC by the browser")
    void resetAtIsNextUtcMidnight() {
        Instant resetAt = service.resetAt(freeMember());

        assertNotNull(resetAt);
        LocalDateTime utc = LocalDateTime.ofInstant(resetAt, ZoneOffset.UTC);
        assertEquals(LocalDate.now(ZoneOffset.UTC).plusDays(1), utc.toLocalDate());
        assertEquals(0, utc.getHour());
        assertEquals(0, utc.getMinute());
        assertEquals(0, utc.getSecond());
    }

    @Test
    @DisplayName("an unlimited plan reports no limit and no reset time")
    void unlimitedQuota() {
        Map<String, Object> quota = service.quota(userWithTier(SubscriptionTier.GOLD));

        assertEquals(true, quota.get("unlimited"));
        assertNull(quota.get("resetAt"));
        assertNull(quota.get("upgradeDirective"));
    }

    @Test
    @DisplayName("a row from a previous UTC day reads as a full allowance, not as zero")
    void previousDayReadsAsFull() {
        MessageAllowance row = new MessageAllowance(7L, 10);
        row.setWindowCount(10);
        // 25 hours ago: always a previous UTC calendar day whatever the hour.
        row.setWindowStart(LocalDateTime.now(ZoneOffset.UTC).minusHours(25));
        when(repository.findById(7L)).thenReturn(Optional.of(row));

        assertEquals(10, service.remaining(freeMember()),
                "yesterday's ten must not block today's ten");
    }

    @Test
    @DisplayName("a member who has never sent reads as a full allowance")
    void missingRowReadsAsFull() {
        when(repository.findById(7L)).thenReturn(Optional.empty());

        Map<String, Object> quota = service.quota(freeMember());

        assertEquals(10, quota.get("remaining"));
        assertNotNull(quota.get("resetAt"));
    }

    @Test
    @DisplayName("each free send is exactly one upsert — no read-then-write race")
    void oneStatementPerSend() {
        upsertReturns(1);

        service.consumeOne(freeMember());

        verify(entityManager, times(1)).createNativeQuery(anyString());
    }

    @Test
    @DisplayName("the upsert keys the counter to the UTC day inside one statement")
    void upsertRollsOverOnTheUtcDayBoundary() {
        upsertReturns(1);

        service.consumeOne(freeMember());

        ArgumentCaptor<String> captor = ArgumentCaptor.forClass(String.class);
        verify(entityManager).createNativeQuery(captor.capture());
        String statement = captor.getValue();

        assertTrue(statement.contains("date_trunc('day', now() AT TIME ZONE 'utc')"),
                "the counter must key to midnight UTC, not to a rolling window");
        assertTrue(statement.contains("ON CONFLICT (user_id) DO UPDATE"),
                "the reset, the increment and the count must be one atomic statement");
        assertTrue(statement.contains("RETURNING window_count"),
                "the caller must read the post-increment count, not a second round trip");
    }
}
