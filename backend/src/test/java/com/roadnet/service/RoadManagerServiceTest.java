package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.ChatSuggestion;
import com.roadnet.model.enums.ChatSuggestionTrigger;
import com.roadnet.model.ManagedAppointment;
import com.roadnet.model.ManagedProfileLink;
import com.roadnet.model.ManagementActivityLog;
import com.roadnet.model.ManagementPermission;
import com.roadnet.model.User;
import com.roadnet.model.enums.AppointmentStatus;
import com.roadnet.model.enums.ManagementPermissionType;
import com.roadnet.model.enums.ManagementStatus;
import com.roadnet.model.enums.NotificationType;
import com.roadnet.model.enums.OperationalStatus;
import com.roadnet.repository.ChatSuggestionRepository;
import com.roadnet.repository.ManagedAppointmentRepository;
import com.roadnet.repository.ManagedProfileLinkRepository;
import com.roadnet.repository.ManagementActivityLogRepository;
import com.roadnet.repository.ManagementPermissionRepository;
import com.roadnet.repository.UserRepository;
import com.roadnet.service.AccessFormulaService;
import com.roadnet.service.MailService;
import com.roadnet.service.NotificationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Unit tests for the Road Manager consent workflow ({@link RoadManagerService}).
 *
 * <p>Covers the positive consent path and the required negative cases:
 * <ul>
 *   <li>NEG-2: a user cannot grant Road Manager access to themselves.</li>
 *   <li>NEG-3: an under-18 requester or owner is rejected (adults-only).</li>
 * </ul>
 * Plus unknown target, duplicate request, unauthenticated actor, and
 * unauthorized responder.
 */
class RoadManagerServiceTest {

    private ManagedProfileLinkRepository linkRepo;
    private ManagementPermissionRepository permRepo;
    private ManagementActivityLogRepository logRepo;
    private UserRepository userRepo;
    private NotificationService notificationService;
    private ManagedAppointmentRepository appointmentRepo;
    private com.roadnet.service.ChatEventService chatEventService;
    private AccessFormulaService accessFormula;
    private MailService mailService;
    private ChatSuggestionRepository chatSuggestionRepository;
    private RoadManagerService service;

    private User owner;
    private User manager;

    @BeforeEach
    void setUp() {
        linkRepo = mock(ManagedProfileLinkRepository.class);
        permRepo = mock(ManagementPermissionRepository.class);
        logRepo = mock(ManagementActivityLogRepository.class);
        userRepo = mock(UserRepository.class);
        notificationService = mock(NotificationService.class);
        appointmentRepo = mock(ManagedAppointmentRepository.class);
        chatEventService = mock(com.roadnet.service.ChatEventService.class);
        accessFormula = mock(AccessFormulaService.class);
        mailService = mock(MailService.class);
        chatSuggestionRepository = mock(ChatSuggestionRepository.class);
        service = new RoadManagerService(linkRepo, permRepo, logRepo, userRepo,
                notificationService, appointmentRepo, chatEventService,
                accessFormula, mailService, chatSuggestionRepository,
                mock(org.springframework.security.crypto.password.PasswordEncoder.class),
                mock(VerificationGate.class));

        owner = adult("owner", "owner@x.test");
        manager = adult("manager", "manager@x.test");
        when(userRepo.findById(owner.getId())).thenReturn(Optional.of(owner));
        when(userRepo.findById(manager.getId())).thenReturn(Optional.of(manager));
        when(linkRepo.save(any(ManagedProfileLink.class))).thenAnswer(i -> {
            ManagedProfileLink l = i.getArgument(0);
            if (l.getId() == null) {
                l.setId(1L);
            }
            return l;
        });
        when(permRepo.save(any())).thenAnswer(i -> i.getArgument(0));
        when(logRepo.save(any())).thenAnswer(i -> i.getArgument(0));
        when(permRepo.findByManagedProfileLinkAndRevokedAtIsNull(any()))
                .thenReturn(List.of());
        when(accessFormula.isRoadManagerEligible(any())).thenReturn(true);
        when(chatSuggestionRepository.save(any())).thenAnswer(i -> i.getArgument(0));
    }

    private long nextId = 100L;

    private User adult(String username, String email) {
        User u = new User();
        u.setId(nextId++);
        u.setUsername(username);
        u.setEmail(email);
        u.setDob(LocalDate.now().minusYears(30));
        return u;
    }

    @Test
    void validConsent_createsPendingLink() {
        when(linkRepo.findFirstByOwnerAndManagerAndStatusIn(
                eq(owner), eq(manager), anyList())).thenReturn(Optional.empty());

        ManagedProfileLink link = service.requestToManage(manager, owner.getId(),
                List.of(ManagementPermissionType.SCHEDULE_APPOINTMENTS));

        assertThat(link.getStatus()).isEqualTo(ManagementStatus.PENDING);
        assertThat(link.getOwner().getId()).isEqualTo(owner.getId());
        assertThat(link.getManager().getId()).isEqualTo(manager.getId());
        assertThat(link.getAuthorizedAt()).isNull();
    }

    @Test
    void neg2_selfGrant_returns403() {
        assertThatThrownBy(() -> service.requestToManage(manager, manager.getId(),
                List.of(ManagementPermissionType.FULL_MANAGEMENT)))
                .isInstanceOf(ApiException.class)
                .satisfies(e -> assertThat(((ApiException) e).getStatus())
                        .isEqualTo(HttpStatus.FORBIDDEN));
    }

    @Test
    void neg3_requesterUnder18_returns403() {
        User minor = adult("minor", "minor@x.test");
        minor.setDob(LocalDate.now().minusYears(12));
        when(userRepo.findById(minor.getId())).thenReturn(Optional.of(minor));

        assertThatThrownBy(() -> service.requestToManage(minor, owner.getId(),
                List.of(ManagementPermissionType.VIEW)))
                .isInstanceOf(ApiException.class)
                .satisfies(e -> {
                    ApiException ex = (ApiException) e;
                    assertThat(ex.getStatus()).isEqualTo(HttpStatus.FORBIDDEN);
                    assertThat(ex.getMessage()).contains("18");
                });
    }

    @Test
    void neg3_ownerUnder18_returns403() {
        User minorOwner = adult("minorowner", "minorowner@x.test");
        minorOwner.setDob(LocalDate.now().minusYears(15));
        when(userRepo.findById(minorOwner.getId())).thenReturn(Optional.of(minorOwner));

        assertThatThrownBy(() -> service.requestToManage(manager, minorOwner.getId(),
                List.of(ManagementPermissionType.VIEW)))
                .isInstanceOf(ApiException.class)
                .satisfies(e -> assertThat(((ApiException) e).getStatus())
                        .isEqualTo(HttpStatus.FORBIDDEN));
    }

    @Test
    void unknownTarget_returns404() {
        when(userRepo.findById(999L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.requestToManage(manager, 999L,
                List.of(ManagementPermissionType.VIEW)))
                .isInstanceOf(ApiException.class)
                .satisfies(e -> assertThat(((ApiException) e).getStatus())
                        .isEqualTo(HttpStatus.NOT_FOUND));
    }

    @Test
    void duplicatePending_returns409() {
        when(linkRepo.findFirstByOwnerAndManagerAndStatusIn(
                eq(owner), eq(manager), anyList()))
                .thenReturn(Optional.of(new ManagedProfileLink()));

        assertThatThrownBy(() -> service.requestToManage(manager, owner.getId(),
                List.of(ManagementPermissionType.VIEW)))
                .isInstanceOf(ApiException.class)
                .satisfies(e -> assertThat(((ApiException) e).getStatus())
                        .isEqualTo(HttpStatus.CONFLICT));
    }

    @Test
    void unauthenticated_returns401() {
        assertThatThrownBy(() -> service.requestToManage(null, owner.getId(),
                List.of(ManagementPermissionType.VIEW)))
                .isInstanceOf(ApiException.class)
                .satisfies(e -> assertThat(((ApiException) e).getStatus())
                        .isEqualTo(HttpStatus.UNAUTHORIZED));
    }

    @Test
    void unauthorizedResponder_returns403() {
        User stranger = adult("stranger", "stranger@x.test");
        ManagedProfileLink link = new ManagedProfileLink();
        link.setId(10L);
        link.setOwner(owner);
        link.setManager(manager);
        link.setStatus(ManagementStatus.PENDING);
        when(linkRepo.findById(10L)).thenReturn(Optional.of(link));

        assertThatThrownBy(() -> service.respond(10L, stranger, true))
                .isInstanceOf(ApiException.class)
                .satisfies(e -> assertThat(((ApiException) e).getStatus())
                        .isEqualTo(HttpStatus.FORBIDDEN));
    }

    @Test
    void ownerCanAllowPending_thenStatusActive() {
        ManagedProfileLink link = new ManagedProfileLink();
        link.setId(11L);
        link.setOwner(owner);
        link.setManager(manager);
        link.setStatus(ManagementStatus.PENDING);
        when(linkRepo.findById(11L)).thenReturn(Optional.of(link));

        ManagedProfileLink updated = service.respond(11L, owner, true);

        assertThat(updated.getStatus()).isEqualTo(ManagementStatus.ACTIVE);
        assertThat(updated.getAuthorizedAt()).isNotNull();
    }

    @Test
    void ownerOnly_canUpdatePermissions() {
        ManagedProfileLink link = activeLink(21L);
        when(linkRepo.findById(21L)).thenReturn(Optional.of(link));

        assertThatThrownBy(() -> service.updatePermissions(21L, manager,
                List.of(ManagementPermissionType.VIEW)))
                .isInstanceOf(ApiException.class)
                .satisfies(e -> assertThat(((ApiException) e).getStatus())
                        .isEqualTo(HttpStatus.FORBIDDEN));
    }

    @Test
    void updatePermissions_capturesPreviousGrantInAudit() {
        ManagedProfileLink link = activeLink(22L);
        when(linkRepo.findById(22L)).thenReturn(Optional.of(link));
        when(permRepo.findByManagedProfileLinkAndRevokedAtIsNull(link))
                .thenReturn(List.of(perm(link, ManagementPermissionType.VIEW),
                        perm(link, ManagementPermissionType.MANAGE_PROFILE)));
        List<ManagementActivityLog> captured = new ArrayList<>();
        when(logRepo.save(any(ManagementActivityLog.class))).thenAnswer(i -> {
            ManagementActivityLog saved = i.getArgument(0);
            captured.add(saved);
            return saved;
        });

        List<ManagementPermission> saved = service.updatePermissions(22L, owner,
                List.of(ManagementPermissionType.STATUS));

        assertThat(saved).hasSize(1);
        assertThat(captured)
                .extracting(ManagementActivityLog::getAction)
                .containsOnly("PERMISSIONS_UPDATED");
        assertThat(captured.get(0).getPreviousValue())
                .isEqualTo("VIEW,MANAGE_PROFILE");
        assertThat(captured.get(0).getNewValue())
                .isEqualTo("STATUS");
    }

    @Test
    void revoke_onlyOwner_whenActive_returnsRevoked() {
        ManagedProfileLink link = activeLink(23L);
        when(linkRepo.findById(23L)).thenReturn(Optional.of(link));
        when(permRepo.findByManagedProfileLinkAndRevokedAtIsNull(link))
                .thenReturn(List.of(perm(link, ManagementPermissionType.VIEW)));

        assertThatThrownBy(() -> service.revoke(23L, manager))
                .isInstanceOf(ApiException.class)
                .satisfies(e -> assertThat(((ApiException) e).getStatus())
                        .isEqualTo(HttpStatus.FORBIDDEN));

        ManagedProfileLink revoked = service.revoke(23L, owner);
        assertThat(revoked.getStatus()).isEqualTo(ManagementStatus.REVOKED);
        assertThat(revoked.getRevokedAt()).isNotNull();
        verify(notificationService).createNotification(
                eq(manager.getId()), any(), any(), any(), eq(23L), eq("/road-manager"));
    }

    @Test
    void viewProfile_requiresActiveAuthorizationWithVIEW() {
        ManagedProfileLink link = activeLink(24L);
        when(userRepo.findById(owner.getId())).thenReturn(Optional.of(owner));
        when(linkRepo.findFirstByOwnerAndManagerAndStatusIn(
                eq(owner), eq(manager), anyList())).thenReturn(Optional.of(link));
        when(permRepo.findByManagedProfileLinkAndRevokedAtIsNull(link)).thenReturn(List.of());

        assertThatThrownBy(() -> service.viewProfile(manager, owner.getId()))
                .isInstanceOf(ApiException.class)
                .satisfies(e -> assertThat(((ApiException) e).getStatus())
                        .isEqualTo(HttpStatus.FORBIDDEN));
    }

    @Test
    void viewProfile_authorizedReturnsProfileAndLogsView() {
        ManagedProfileLink link = activeLink(25L);
        when(userRepo.findById(owner.getId())).thenReturn(Optional.of(owner));
        when(linkRepo.findFirstByOwnerAndManagerAndStatusIn(
                eq(owner), eq(manager), anyList())).thenReturn(Optional.of(link));
        when(permRepo.findByManagedProfileLinkAndRevokedAtIsNull(link))
                .thenReturn(List.of(perm(link, ManagementPermissionType.VIEW)));

        Map<String, Object> profile = service.viewProfile(manager, owner.getId());

        assertThat(profile.get("username")).isEqualTo(owner.getUsername());
        assertThat(((Map<?, ?>) profile.get("relationship")).get("myRole"))
                .isEqualTo("manager");
        verify(logRepo).save(any(ManagementActivityLog.class));
    }

    @Test
    void searchOwners_excludesSelfAndMinors() {
        User minor = adult("teen", "teen@x.test");
        minor.setDob(LocalDate.now().minusYears(15));
        when(userRepo.findByEmail("owner@x.test")).thenReturn(Optional.of(owner));
        when(userRepo.findByUsername("owner")).thenReturn(Optional.of(owner));
        when(userRepo.findTop6ByUsernameContainingIgnoreCase("owner")).thenReturn(List.of());
        when(userRepo.findTop6ByDisplayNameContainingIgnoreCase("owner"))
                .thenReturn(List.of(minor, manager, owner));

        List<Map<String, Object>> found = service.searchOwners(manager, "owner");

        assertThat(found).extracting(m -> m.get("username"))
                .containsExactly("owner");
    }

    @Test
    void myManagedProfiles_summaryIsManagerLens() {
        ManagedProfileLink link = activeLink(26L);
        when(linkRepo.findByManagerOrderByRequestedAtDesc(manager))
                .thenReturn(List.of(link, pendingLink(27L)));

        List<Map<String, Object>> rows = service.myManagedProfiles(manager.getId());

        assertThat(rows).hasSize(2);
        assertThat(rows).allSatisfy(r -> assertThat(r.get("myRole")).isEqualTo("manager"));
    }

    @Test
    void receivedRequests_summaryIsOwnerLens() {
        ManagedProfileLink link = pendingLink(28L);
        when(linkRepo.findByOwnerOrderByRequestedAtDesc(owner)).thenReturn(List.of(link));

        List<Map<String, Object>> rows = service.receivedRequests(owner.getId());

        assertThat(rows).hasSize(1);
        assertThat(rows.get(0).get("myRole")).isEqualTo("owner");
    }

    @Test
    void activityForLink_onlyPartyMayRead() {
        ManagedProfileLink link = activeLink(29L);
        User stranger = adult("stranger", "stranger@x.test");
        when(linkRepo.findById(29L)).thenReturn(Optional.of(link));

        assertThatThrownBy(() -> service.activityForLink(29L, stranger))
                .isInstanceOf(ApiException.class)
                .satisfies(e -> assertThat(((ApiException) e).getStatus())
                        .isEqualTo(HttpStatus.FORBIDDEN));

        assertThatThrownBy(() -> service.activityForLink(29L, manager))
                .isInstanceOf(ApiException.class)
                .satisfies(e -> assertThat(((ApiException) e).getStatus())
                        .isEqualTo(HttpStatus.FORBIDDEN));

        when(permRepo.findByManagedProfileLinkAndRevokedAtIsNull(link))
                .thenReturn(List.of(perm(link, ManagementPermissionType.VIEW_ACTIVITY)));
        ManagementActivityLog entry = new ManagementActivityLog();
        entry.setId(1L);
        entry.setManagedProfileLink(link);
        entry.setActor(manager);
        entry.setAction("REQUEST_CREATED");
        entry.setPreviousValue("none");
        entry.setNewValue("PENDING");
        when(logRepo.findByManagedProfileLinkOrderByTimestampDesc(link))
                .thenReturn(List.of(entry));

        List<Map<String, Object>> rows = service.activityForLink(29L, manager);

        assertThat(rows).hasSize(1);
        assertThat(rows.get(0).get("action")).isEqualTo("REQUEST_CREATED");
    }

    private ManagedProfileLink activeLink(Long id) {
        ManagedProfileLink link = new ManagedProfileLink();
        link.setId(id);
        link.setOwner(owner);
        link.setManager(manager);
        link.setStatus(ManagementStatus.ACTIVE);
        return link;
    }

    private ManagedProfileLink pendingLink(Long id) {
        ManagedProfileLink link = new ManagedProfileLink();
        link.setId(id);
        link.setOwner(owner);
        link.setManager(manager);
        link.setStatus(ManagementStatus.PENDING);
        return link;
    }

    private ManagementPermission perm(ManagedProfileLink link, ManagementPermissionType type) {
        ManagementPermission p = new ManagementPermission();
        p.setManagedProfileLink(link);
        p.setPermissionType(type);
        return p;
    }

    /* ---------- Post-approval actions (permission-gated, audited) ---------- */

    @Test
    void updateManagedProfile_requiresManagePermission() {
        ManagedProfileLink link = activeLink(40L);
        stubActive(link, ManagementPermissionType.VIEW);

        assertThatThrownBy(() -> service.updateManagedProfile(manager, owner.getId(),
                Map.of("bio", "hello")))
                .isInstanceOf(ApiException.class)
                .satisfies(e -> assertThat(((ApiException) e).getStatus())
                        .isEqualTo(HttpStatus.FORBIDDEN));
    }

    @Test
    void updateManagedProfile_editsWhitelistedFields() {
        ManagedProfileLink link = activeLink(41L);
        stubActive(link, ManagementPermissionType.MANAGE_PROFILE);
        List<ManagementActivityLog> captured = new ArrayList<>();
        when(logRepo.save(any(ManagementActivityLog.class))).thenAnswer(i -> {
            ManagementActivityLog saved = i.getArgument(0);
            captured.add(saved);
            return saved;
        });

        Map<String, Object> updated = service.updateManagedProfile(manager, owner.getId(),
                Map.of("bio", "New story", "city", "Kigali"));

        assertThat(updated.get("bio")).isEqualTo("New story");
        assertThat(updated.get("city")).isEqualTo("Kigali");
        assertThat(captured).extracting(ManagementActivityLog::getAction)
                .contains("PROFILE_EDITED");
        verify(notificationService).createNotification(
                eq(owner.getId()), any(), any(), any(), any(), any());
    }

    @Test
    void setOperationalStatus_requiresStatusPermission() {
        ManagedProfileLink link = activeLink(42L);
        stubActive(link, ManagementPermissionType.VIEW);

        assertThatThrownBy(() -> service.setOperationalStatus(manager, owner.getId(),
                OperationalStatus.BUSY))
                .isInstanceOf(ApiException.class)
                .satisfies(e -> assertThat(((ApiException) e).getStatus())
                        .isEqualTo(HttpStatus.FORBIDDEN));
    }

    @Test
    void setOperationalStatus_updatesAndAudits() {
        ManagedProfileLink link = activeLink(43L);
        stubActive(link, ManagementPermissionType.STATUS);
        when(linkRepo.save(link)).thenReturn(link);

        Map<String, Object> summary = service.setOperationalStatus(manager, owner.getId(),
                OperationalStatus.AVAILABLE_FOR_APPOINTMENT);

        assertThat(summary.get("operationalStatus"))
                .isEqualTo("AVAILABLE_FOR_APPOINTMENT");
        verify(notificationService).createNotification(
                eq(owner.getId()), any(), any(), any(), any(), any());
    }

    @Test
    void createAppointment_requiresSchedulePermission() {
        ManagedProfileLink link = activeLink(44L);
        stubActive(link, ManagementPermissionType.VIEW);

        assertThatThrownBy(() -> service.createAppointment(manager, owner.getId(),
                Map.of("title", "Review", "scheduledAt",
                        LocalDateTime.now().plusDays(1).toString())))
                .isInstanceOf(ApiException.class)
                .satisfies(e -> assertThat(((ApiException) e).getStatus())
                        .isEqualTo(HttpStatus.FORBIDDEN));
    }

    @Test
    void createAppointment_createsAndAudits() {
        ManagedProfileLink link = activeLink(45L);
        stubActive(link, ManagementPermissionType.SCHEDULE_APPOINTMENTS);
        when(appointmentRepo.save(any(ManagedAppointment.class)))
                .thenAnswer(i -> i.getArgument(0));

        Map<String, Object> created = service.createAppointment(manager, owner.getId(),
                Map.of("title", "Doctor visit",
                        "scheduledAt", LocalDateTime.now().plusDays(2).toString(),
                        "durationMinutes", 45));

        assertThat(created.get("title")).isEqualTo("Doctor visit");
        assertThat(created.get("durationMinutes")).isEqualTo(45);
        assertThat(created.get("status")).isEqualTo("PLANNED");
        verify(notificationService).createNotification(
                eq(owner.getId()), any(), any(), any(), any(), any());
    }

    @Test
    void appointmentLifecycle_ownerAndManagerCanAct() {
        ManagedProfileLink link = activeLink(46L);
        when(linkRepo.findById(46L)).thenReturn(Optional.of(link));
        when(permRepo.findByManagedProfileLinkAndRevokedAtIsNull(link))
                .thenReturn(List.of(perm(link, ManagementPermissionType.SCHEDULE_APPOINTMENTS)));
        ManagedAppointment appt = new ManagedAppointment();
        appt.setId(1L);
        appt.setManagedProfileLink(link);
        appt.setTitle("Consultation");
        appt.setScheduledAt(LocalDateTime.now().plusDays(1));
        appt.setStatus(AppointmentStatus.PLANNED);
        appt.setDurationMinutes(60);
        appt.setCreatedBy(manager);
        when(appointmentRepo.findById(1L)).thenReturn(Optional.of(appt));
        when(appointmentRepo.save(any(ManagedAppointment.class)))
                .thenAnswer(i -> i.getArgument(0));

        Map<String, Object> confirmed = service.confirmAppointment(owner, 1L);
        assertThat(confirmed.get("status")).isEqualTo("CONFIRMED");

        Map<String, Object> moved = service.rescheduleAppointment(manager, 1L,
                LocalDateTime.now().plusDays(3), 30);
        assertThat(moved.get("durationMinutes")).isEqualTo(30);

        Map<String, Object> cancelled = service.cancelAppointment(manager, 1L, "conflict");
        assertThat(cancelled.get("status")).isEqualTo("CANCELLED");
    }

    @Test
    void expiredAuthorization_revokesImplicitAccess() {
        ManagedProfileLink link = activeLink(47L);
        link.setExpiresAt(LocalDateTime.now().minusMinutes(1));
        when(permRepo.findByManagedProfileLinkAndRevokedAtIsNull(link))
                .thenReturn(List.of(perm(link, ManagementPermissionType.FULL_MANAGEMENT)));

        assertThat(service.hasPermission(link, ManagementPermissionType.MANAGE_PROFILE))
                .isFalse();
    }

    /* ------------------------------------------------------------------
     * Professional platform extensions (withdraw, VIEW_ACTIVITY, expiry,
     * bulk operations, overview).
     * ---------------------------------------------------------------- */

    @Test
    void withdraw_onlyManager_andOnlyWhenPending() {
        ManagedProfileLink link = pendingLink(60L);
        when(linkRepo.findById(60L)).thenReturn(Optional.of(link));
        when(permRepo.findByManagedProfileLinkAndRevokedAtIsNull(link)).thenReturn(List.of());

        assertThatThrownBy(() -> service.withdrawRequest(60L, owner))
                .isInstanceOf(ApiException.class)
                .satisfies(e -> assertThat(((ApiException) e).getStatus())
                        .isEqualTo(HttpStatus.FORBIDDEN));

        ManagedProfileLink withdrawn = service.withdrawRequest(60L, manager);
        assertThat(withdrawn.getStatus()).isEqualTo(ManagementStatus.CANCELLED);
        verify(notificationService).createNotification(
                eq(owner.getId()), eq(NotificationType.ROAD_MANAGER_REQUEST_CANCELLED),
                any(), any(), eq(60L), eq("/road-manager"));

        assertThatThrownBy(() -> service.withdrawRequest(60L, manager))
                .isInstanceOf(ApiException.class)
                .satisfies(e -> assertThat(((ApiException) e).getStatus())
                        .isEqualTo(HttpStatus.CONFLICT));
    }

    @Test
    void activityForLink_managerNeedsViewActivityPermission() {
        ManagedProfileLink link = activeLink(61L);
        when(linkRepo.findById(61L)).thenReturn(Optional.of(link));

        assertThatThrownBy(() -> service.activityForLink(61L, manager))
                .isInstanceOf(ApiException.class)
                .satisfies(e -> assertThat(((ApiException) e).getStatus())
                        .isEqualTo(HttpStatus.FORBIDDEN));

        when(permRepo.findByManagedProfileLinkAndRevokedAtIsNull(link))
                .thenReturn(List.of(perm(link, ManagementPermissionType.VIEW_ACTIVITY)));
        ManagementActivityLog entry = new ManagementActivityLog();
        entry.setId(1L);
        entry.setManagedProfileLink(link);
        entry.setActor(manager);
        entry.setAction("PROFILE_EDITED");
        when(logRepo.findByManagedProfileLinkOrderByTimestampDesc(link))
                .thenReturn(List.of(entry));

        List<Map<String, Object>> rows = service.activityForLink(61L, manager);
        assertThat(rows).hasSize(1);
        assertThat(rows.get(0).get("action")).isEqualTo("PROFILE_EDITED");
    }

    @Test
    void activityForUser_managerLinksNeedViewActivity() {
        ManagedProfileLink ownedAsOwner = activeLink(62L);
        ownedAsOwner.setOwner(manager);
        ownedAsOwner.setManager(owner);
        ManagedProfileLink noPerm = activeLink(63L);
        ManagedProfileLink withPerm = activeLink(64L);
        when(linkRepo.findByOwnerOrderByRequestedAtDesc(manager))
                .thenReturn(List.of(ownedAsOwner));
        when(linkRepo.findByManagerOrderByRequestedAtDesc(manager))
                .thenReturn(List.of(noPerm, withPerm));
        when(permRepo.findByManagedProfileLinkAndRevokedAtIsNull(withPerm))
                .thenReturn(List.of(perm(withPerm, ManagementPermissionType.VIEW_ACTIVITY)));
        ManagementActivityLog a = new ManagementActivityLog();
        a.setId(1L);
        a.setManagedProfileLink(ownedAsOwner);
        ManagementActivityLog b = new ManagementActivityLog();
        b.setId(2L);
        b.setManagedProfileLink(withPerm);
        when(logRepo.findByManagedProfileLinkInOrderByTimestampDesc(List.of(ownedAsOwner, withPerm)))
                .thenReturn(List.of(a, b));

        List<Map<String, Object>> rows = service.activityForUser(manager.getId());

        assertThat(rows).hasSize(2); // owned link + VIEW_ACTIVITY link only
    }

    @Test
    void expireStalePending_marksOnlyOldPendings() {
        ManagedProfileLink stale = pendingLink(65L);
        stale.setRequestedAt(LocalDateTime.now().minusDays(40));
        ManagedProfileLink fresh = pendingLink(66L);
        fresh.setRequestedAt(LocalDateTime.now().minusDays(2));
        when(linkRepo.findByStatus(ManagementStatus.PENDING)).thenReturn(List.of(stale, fresh));
        when(linkRepo.save(any(ManagedProfileLink.class))).thenAnswer(i -> i.getArgument(0));

        service.expireStalePending();

        assertThat(stale.getStatus()).isEqualTo(ManagementStatus.EXPIRED);
        assertThat(fresh.getStatus()).isEqualTo(ManagementStatus.PENDING);
    }

    @Test
    void bulkRespond_skipsItemsThatCannotBeProcessed() {
        ManagedProfileLink mine = pendingLink(70L);
        ManagedProfileLink other = pendingLink(71L);
        User otherOwner = adult("otherowner", "otherowner@x.test");
        other.setOwner(otherOwner);
        when(linkRepo.findById(70L)).thenReturn(Optional.of(mine));
        when(linkRepo.findById(71L)).thenReturn(Optional.of(other));

        List<Map<String, Object>> results = service.bulkRespond(owner, List.of(70L, 71L), true);

        assertThat(results).hasSize(2);
        assertThat(results.get(0).get("ok")).isEqualTo(true);
        assertThat(results.get(1).get("ok")).isEqualTo(false);
        assertThat(results.get(1).get("error")).isNotNull();
        assertThat(mine.getStatus()).isEqualTo(ManagementStatus.ACTIVE);
        assertThat(other.getStatus()).isEqualTo(ManagementStatus.PENDING);
    }

    @Test
    void bulkRevoke_skipsNonOwnedLinks() {
        ManagedProfileLink mine = activeLink(72L);
        ManagedProfileLink other = activeLink(73L);
        User otherOwner = adult("otherowner", "otherowner@x.test");
        other.setOwner(otherOwner);
        when(linkRepo.findById(72L)).thenReturn(Optional.of(mine));
        when(linkRepo.findById(73L)).thenReturn(Optional.of(other));

        List<Map<String, Object>> results = service.bulkRevoke(owner, List.of(72L, 73L));

        assertThat(results.get(0).get("ok")).isEqualTo(true);
        assertThat(results.get(1).get("ok")).isEqualTo(false);
        assertThat(mine.getStatus()).isEqualTo(ManagementStatus.REVOKED);
    }

    @Test
    void bulkStatus_skipsProfilesWithoutStatusPermission() {
        ManagedProfileLink noPerm = activeLink(74L);
        ManagedProfileLink withPerm = activeLink(75L);
        when(linkRepo.findById(74L)).thenReturn(Optional.of(noPerm));
        when(linkRepo.findById(75L)).thenReturn(Optional.of(withPerm));
        when(permRepo.findByManagedProfileLinkAndRevokedAtIsNull(withPerm))
                .thenReturn(List.of(perm(withPerm, ManagementPermissionType.STATUS)));

        List<Map<String, Object>> results = service.bulkStatus(manager,
                List.of(74L, 75L), OperationalStatus.BUSY);

        assertThat(results).hasSize(2);
        assertThat(results.get(0).get("ok")).isEqualTo(false);
        assertThat(results.get(1).get("ok")).isEqualTo(true);
        assertThat(noPerm.getOperationalStatus()).isEqualTo(OperationalStatus.AVAILABLE);
        assertThat(withPerm.getOperationalStatus()).isEqualTo(OperationalStatus.BUSY);
    }

    @Test
    void overview_reportsRealCountsAndAttention() {
        ManagedProfileLink pendingIn = pendingLink(76L);
        when(linkRepo.findByOwnerOrderByRequestedAtDesc(owner)).thenReturn(List.of(pendingIn));
        when(linkRepo.findByManagerOrderByRequestedAtDesc(owner)).thenReturn(List.of());
        when(linkRepo.findByStatus(ManagementStatus.PENDING)).thenReturn(List.of());

        Map<String, Object> overview = service.overview(owner);

        Map<?, ?> kpi = (Map<?, ?>) overview.get("kpi");
        assertThat(kpi.get("awaitingDecision")).isEqualTo(1L);
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> attention =
                (List<Map<String, Object>>) overview.get("attention");
        assertThat(attention).extracting(m -> m.get("key")).contains("decision");
        assertThat(overview.get("recentActivity")).isNotNull();
        assertThat(overview.get("upcomingAppointments")).isNotNull();
    }

    /* ---------- Add person: temporary password contract ---------- */

    /**
     * The temporary password is emailed in plaintext, so it must be hashed on the
     * way in and flagged so it cannot become the member's standing credential.
     */
    @Test
    void addPersonToManage_hashesAndFlagsTheTemporaryPassword() {
        PasswordEncoder encoder = mock(PasswordEncoder.class);
        when(encoder.encode(anyString())).thenReturn("hashed::temp");
        RoadManagerService svc = new RoadManagerService(linkRepo, permRepo, logRepo, userRepo,
                notificationService, appointmentRepo, chatEventService, accessFormula,
                mailService, chatSuggestionRepository, encoder, mock(VerificationGate.class));
        when(accessFormula.isRoadManagerEligible(manager)).thenReturn(true);

        final List<User> saved = new ArrayList<>();
        when(userRepo.save(any(User.class))).thenAnswer(i -> {
            User u = i.getArgument(0);
            if (u.getId() == null) u.setId(nextId++);
            saved.add(u);
            return u;
        });
        when(userRepo.findByEmail("new@x.test")).thenReturn(Optional.empty());
        when(userRepo.existsByUsername(anyString())).thenReturn(false);
        when(userRepo.existsByEmail(anyString())).thenReturn(false);
        when(linkRepo.findFirstByOwnerAndManagerAndStatusIn(any(), any(), anyList()))
                .thenReturn(Optional.empty());
        when(linkRepo.save(any(ManagedProfileLink.class))).thenAnswer(i -> {
            ManagedProfileLink l = i.getArgument(0);
            if (l.getId() == null) l.setId(nextId++);
            return l;
        });

        Map<String, Object> result = svc.addPersonToManage(manager,
                Map.of("email", "new@x.test", "displayName", "New Person"));

        assertThat(result.get("credentialsSent")).isEqualTo(true);
        assertThat(result)
                .as("the generated password must never come back over the API")
                .doesNotContainValue("tempPassword");
        User created = saved.stream()
                .filter(u -> "new@x.test".equals(u.getEmail()))
                .findFirst().orElseThrow();
        assertThat(created.getPasswordHash())
                .as("the emailed secret must never be stored in the clear")
                .isEqualTo("hashed::temp");
        assertThat(created.isMustChangePassword())
                .as("an emailed plaintext password has to be changed on first use")
                .isTrue();
        assertThat(created.isVerified())
                .as("a manager cannot vouch for identity")
                .isFalse();
        verify(mailService).sendNotification(eq("new@x.test"), anyString(), anyString(), anyString());
    }

    /* ---------- Chat suggestions on accept / decline / revoke ---------- */

    @Test
    void acceptRaisesAChatSuggestionForTheManager() {
        ManagedProfileLink link = pendingLink(70L);
        when(linkRepo.findById(70L)).thenReturn(Optional.of(link));
        when(linkRepo.save(any(ManagedProfileLink.class))).thenAnswer(i -> i.getArgument(0));

        service.respond(70L, owner, true);

        verify(chatSuggestionRepository).save(argThat(s ->
                s.getTriggerType() == ChatSuggestionTrigger.ROAD_MANAGER_ACCESS_GRANTED
                        && manager.getId().equals(s.getUser().getId())));
    }

    @Test
    void declineRaisesAChatSuggestionTellingTheManagerItIsOver() {
        ManagedProfileLink link = pendingLink(71L);
        when(linkRepo.findById(71L)).thenReturn(Optional.of(link));
        when(linkRepo.save(any(ManagedProfileLink.class))).thenAnswer(i -> i.getArgument(0));

        service.respond(71L, owner, false);

        verify(chatSuggestionRepository).save(argThat(s ->
                s.getTriggerType() == ChatSuggestionTrigger.ROAD_MANAGER_REQUEST_RECEIVED
                        && manager.getId().equals(s.getUser().getId())));
    }

    @Test
    void newRequestRaisesAChatSuggestionNamingThePermissions() {
        when(linkRepo.findFirstByOwnerAndManagerAndStatusIn(
                eq(owner), eq(manager), anyList())).thenReturn(Optional.empty());
        when(linkRepo.save(any(ManagedProfileLink.class))).thenAnswer(i -> {
            ManagedProfileLink l = i.getArgument(0);
            if (l.getId() == null) l.setId(nextId++);
            return l;
        });

        service.requestToManage(manager, owner.getId(),
                List.of(ManagementPermissionType.VIEW, ManagementPermissionType.SCHEDULE_APPOINTMENTS));

        verify(chatSuggestionRepository).save(argThat(s -> {
            if (s.getTriggerType() != ChatSuggestionTrigger.ROAD_MANAGER_REQUEST_RECEIVED) {
                return false;
            }
            if (!owner.getId().equals(s.getUser().getId())) {
                return false;
            }
            // The body has to name what is being asked for, otherwise the owner
            // cannot make an informed decision.
            return s.getBody().contains("view") && s.getBody().contains("schedule appointments");
        }));
    }

    private void stubActive(ManagedProfileLink link, ManagementPermissionType type) {
        when(linkRepo.findFirstByOwnerAndManagerAndStatusIn(
                eq(link.getOwner()), eq(link.getManager()), anyList()))
                .thenReturn(Optional.of(link));
        when(permRepo.findByManagedProfileLinkAndRevokedAtIsNull(link))
                .thenReturn(List.of(perm(link, type)));
        when(appointmentRepo.findUpcoming(eq(link), anyList(), any()))
                .thenReturn(List.of());
        when(appointmentRepo.countByManagedProfileLink(link)).thenReturn(0L);
    }

    /* ---------- Revoke is immediate on every read path ---------- */

    /**
     * The defect this pins: a revoked manager is still recorded as
     * {@code link.manager}, so the old party-only check kept answering yes and
     * the appointment book kept being served after the owner cut access.
     */
    @Test
    void listAppointments_revokedManagerIsRefused() {
        ManagedProfileLink link = activeLink(60L);
        link.setStatus(ManagementStatus.REVOKED);
        link.setRevokedAt(LocalDateTime.now());
        when(linkRepo.findById(60L)).thenReturn(Optional.of(link));
        // Permissions are revoked too, so the VIEW re-check fails independently.
        when(permRepo.findByManagedProfileLinkAndRevokedAtIsNull(link)).thenReturn(List.of());

        assertThatThrownBy(() -> service.listAppointments(manager, 60L))
                .isInstanceOf(ApiException.class)
                .satisfies(e -> {
                    assertThat(((ApiException) e).getStatus()).isEqualTo(HttpStatus.FORBIDDEN);
                    assertThat(((ApiException) e).getMessage())
                            .as("the refusal must say the authorization is revoked, not that "
                                    + "some unrelated permission is missing")
                            .contains("revoked");
                });
        verify(appointmentRepo, never())
                .findByManagedProfileLinkOrderByScheduledAtDesc(any());
    }

    @Test
    void listAppointments_pendingManagerIsRefused() {
        ManagedProfileLink link = pendingLink(61L);
        when(linkRepo.findById(61L)).thenReturn(Optional.of(link));

        assertThatThrownBy(() -> service.listAppointments(manager, 61L))
                .isInstanceOf(ApiException.class)
                .satisfies(e -> assertThat(((ApiException) e).getStatus())
                        .isEqualTo(HttpStatus.FORBIDDEN));
    }

    /** The owner must keep access to their own calendar after any revoke. */
    @Test
    void listAppointments_ownerStillReadsAfterRevoke() {
        ManagedProfileLink link = activeLink(62L);
        link.setStatus(ManagementStatus.REVOKED);
        link.setRevokedAt(LocalDateTime.now());
        when(linkRepo.findById(62L)).thenReturn(Optional.of(link));
        ManagedAppointment appt = new ManagedAppointment();
        appt.setId(9L);
        appt.setManagedProfileLink(link);
        appt.setTitle("Checkup");
        appt.setScheduledAt(LocalDateTime.now().plusDays(1));
        appt.setStatus(AppointmentStatus.PLANNED);
        appt.setDurationMinutes(30);
        when(appointmentRepo.findByManagedProfileLinkOrderByScheduledAtDesc(link))
                .thenReturn(List.of(appt));

        assertThat(service.listAppointments(owner, 62L)).hasSize(1);
    }

    /* ---------- VIEW is implied by any grant ---------- */

    @Test
    void anyGrantedPermissionImpliesView() {
        ManagedProfileLink link = activeLink(63L);
        stubActive(link, ManagementPermissionType.SCHEDULE_APPOINTMENTS);

        assertThat(service.hasPermission(link, ManagementPermissionType.VIEW))
                .as("a manager who may book an appointment can see the calendar; "
                        + "otherwise they write to a profile they cannot read")
                .isTrue();
    }

    @Test
    void fullManagementImpliesEverything() {
        ManagedProfileLink link = activeLink(64L);
        stubActive(link, ManagementPermissionType.FULL_MANAGEMENT);

        for (ManagementPermissionType type : ManagementPermissionType.values()) {
            assertThat(service.hasPermission(link, type)).isTrue();
        }
    }

    @Test
    void noPermissionsMeansNoAccess() {
        ManagedProfileLink link = activeLink(65L);
        when(permRepo.findByManagedProfileLinkAndRevokedAtIsNull(link)).thenReturn(List.of());

        assertThat(service.hasPermission(link, ManagementPermissionType.VIEW)).isFalse();
    }

    @Test
    void expiredLinkGrantsNothing() {
        ManagedProfileLink link = activeLink(66L);
        link.setExpiresAt(LocalDateTime.now().minusMinutes(1));
        stubActive(link, ManagementPermissionType.FULL_MANAGEMENT);

        assertThat(service.hasPermission(link, ManagementPermissionType.VIEW))
                .as("an expired authorization is not access, even with every permission")
                .isFalse();
    }
}