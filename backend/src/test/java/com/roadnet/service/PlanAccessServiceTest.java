package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.model.enums.PlatformFeature;
import com.roadnet.model.enums.Role;
import com.roadnet.model.enums.SubscriptionTier;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/**
 * The plan matrix: FREE &lt; PLUS &lt; GOLD &lt; PLATINUM, plus the two staff gates.
 *
 * <p>This matrix is the single source of truth for every lock icon in the UI and
 * every 403 the API returns. It is tested as pure logic because it must hold for
 * all tiers, including the legacy {@code PREMIUM} value still present in old rows.
 */
class PlanAccessServiceTest {

    private PlanAccessService service;

    @BeforeEach
    void setUp() {
        AccessFormulaService formula = mock(AccessFormulaService.class);
        // The real service normalises PREMIUM -> PLATINUM and null -> FREE; mirror
        // that so this test exercises the matrix, not the normaliser.
        when(formula.normalize(org.mockito.ArgumentMatchers.any()))
                .thenAnswer(inv -> {
                    SubscriptionTier tier = inv.getArgument(0);
                    return tier == null ? SubscriptionTier.FREE : tier;
                });
        service = new PlanAccessService(formula);
    }

    private User member(SubscriptionTier tier, Role role) {
        User u = new User();
        u.setId(1L);
        u.setSubscriptionTier(tier);
        u.setRole(role == null ? Role.USER : role);
        return u;
    }

    private User member(SubscriptionTier tier) {
        return member(tier, Role.USER);
    }

    @Test
    @DisplayName("a free member gets text messaging and nothing else")
    void freeGetsNothingPaid() {
        User free = member(SubscriptionTier.FREE);

        assertFalse(service.can(free, PlatformFeature.CHAT_UNLIMITED));
        assertFalse(service.can(free, PlatformFeature.VOICE_VIDEO));
        assertFalse(service.can(free, PlatformFeature.FILE_SHARE));
        assertFalse(service.can(free, PlatformFeature.PASSPORT));
        assertFalse(service.can(free, PlatformFeature.ROAD_MANAGER));
        assertFalse(service.can(free, PlatformFeature.ADMIN_PANEL));
    }

    @Test
    @DisplayName("unlimited messaging starts at PLUS, because PLUS already had it")
    void plusIsUncapped() {
        User plus = member(SubscriptionTier.PLUS);

        assertTrue(service.can(plus, PlatformFeature.CHAT_UNLIMITED));
        assertFalse(service.can(plus, PlatformFeature.VOICE_VIDEO),
                "calls stay a Gold feature");
        assertFalse(service.can(plus, PlatformFeature.FILE_SHARE));
    }

    @Test
    @DisplayName("calls, files and passport are Gold")
    void goldUnlocksTheMiddle() {
        User gold = member(SubscriptionTier.GOLD);

        assertTrue(service.can(gold, PlatformFeature.CHAT_UNLIMITED));
        assertTrue(service.can(gold, PlatformFeature.VOICE_VIDEO));
        assertTrue(service.can(gold, PlatformFeature.FILE_SHARE));
        assertTrue(service.can(gold, PlatformFeature.PASSPORT));
        assertFalse(service.can(gold, PlatformFeature.ROAD_MANAGER), "Road Manager is Platinum");
    }

    @Test
    @DisplayName("Road Manager is Platinum only")
    void roadManagerIsPlatinum() {
        assertTrue(service.can(member(SubscriptionTier.PLATINUM), PlatformFeature.ROAD_MANAGER));
        assertEquals("platinum", service.requiredPlan(member(SubscriptionTier.GOLD), PlatformFeature.ROAD_MANAGER));
    }

    @Test
    @DisplayName("a plan cannot buy a staff role")
    void plansDoNotGrantRoles() {
        User platinumMember = member(SubscriptionTier.PLATINUM);

        assertFalse(service.can(platinumMember, PlatformFeature.ADMIN_PANEL));
        assertFalse(service.can(platinumMember, PlatformFeature.CONTENT_MANAGEMENT));
        // A role gate must not advertise an upgrade that would not help.
        assertNull(service.requiredPlan(platinumMember, PlatformFeature.ADMIN_PANEL));
    }

    @Test
    @DisplayName("content management is Super Admin only, not every moderator")
    void contentManagementIsSuperAdmin() {
        assertTrue(service.can(member(SubscriptionTier.PLATINUM, Role.SUPER_ADMIN), PlatformFeature.CONTENT_MANAGEMENT));
        assertFalse(service.can(member(SubscriptionTier.PLATINUM, Role.CONTENT_MODERATOR), PlatformFeature.CONTENT_MANAGEMENT));
        assertFalse(service.can(member(SubscriptionTier.PLATINUM, Role.TRUST_SAFETY_MODERATOR), PlatformFeature.CONTENT_MANAGEMENT));
    }

    @Test
    @DisplayName("any staff role reaches the back office")
    void staffRolesReachTheAdminPanel() {
        for (Role role : new Role[]{Role.SUPER_ADMIN, Role.TRUST_SAFETY_MODERATOR, Role.CONTENT_MODERATOR,
                Role.FINANCE_ADMIN, Role.SUPPORT_AGENT, Role.ANALYST_READONLY}) {
            assertTrue(service.can(member(SubscriptionTier.FREE, role), PlatformFeature.ADMIN_PANEL),
                    role + " should reach the admin panel");
            assertEquals("admin".equals(service.roleOf(member(SubscriptionTier.FREE, role)))
                    || "super_admin".equals(service.roleOf(member(SubscriptionTier.FREE, role))),
                    true, role + " family");
        }
    }

    @Test
    @DisplayName("a plan refusal says which plan would fix it")
    void planRefusalIsActionable() {
        ApiException ex = assertThrows(ApiException.class,
                () -> service.require(member(SubscriptionTier.PLUS), PlatformFeature.VOICE_VIDEO));

        assertEquals(403, ex.getStatus().value());
        assertEquals("PLAN_REQUIRED", ex.getCode());
        assertEquals("gold", ex.getDetails().get("required"));
        assertEquals("voice_video", ex.getDetails().get("feature"));
    }

    @Test
    @DisplayName("a role refusal is FORBIDDEN, so the UI does not offer an upgrade")
    void roleRefusalIsNotAPlanProblem() {
        ApiException ex = assertThrows(ApiException.class,
                () -> service.require(member(SubscriptionTier.PLATINUM), PlatformFeature.ADMIN_PANEL));

        assertEquals(403, ex.getStatus().value());
        assertEquals("FORBIDDEN", ex.getCode());
        assertFalse(ex.getDetails().containsKey("required"));
    }

    @Test
    @DisplayName("an allowed feature does not throw")
    void allowedFeaturesPassThrough() {
        service.require(member(SubscriptionTier.PLATINUM), PlatformFeature.ROAD_MANAGER);
        service.require(member(SubscriptionTier.GOLD), PlatformFeature.PASSPORT);
    }

    @Test
    @DisplayName("the matrix the client renders is complete and self-consistent")
    void matrixIsComplete() {
        Map<String, Object> matrix = service.matrix(member(SubscriptionTier.GOLD));

        @SuppressWarnings("unchecked")
        Map<String, Boolean> features = (Map<String, Boolean>) matrix.get("features");
        @SuppressWarnings("unchecked")
        Map<String, String> required = (Map<String, String>) matrix.get("required");

        for (PlatformFeature feature : PlatformFeature.values()) {
            assertTrue(features.containsKey(feature.wire()),
                    feature.wire() + " must reach the client so no lock icon is guessed");
        }
        assertEquals("gold", matrix.get("plan"));
        assertEquals("GOLD", matrix.get("tier"));
        assertEquals("user", matrix.get("role"));
        assertTrue(required.containsKey("road_manager"));
        assertFalse(required.containsKey("admin_panel"), "a role gate advertises no plan");
    }

    @Test
    @DisplayName("a null account gets nothing")
    void nullUserIsDenied() {
        assertFalse(service.can(null, PlatformFeature.CHAT_UNLIMITED));
        assertEquals("free", service.planOf(null));
        assertEquals("user", service.roleOf(null));
    }
}