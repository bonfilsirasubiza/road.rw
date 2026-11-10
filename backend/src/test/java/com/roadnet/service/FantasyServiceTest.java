package com.roadnet.service;

import com.roadnet.dto.fantasy.FantasyInvitationCreateRequest;
import com.roadnet.dto.fantasy.FantasyInvitationRespondRequest;
import com.roadnet.dto.fantasy.FantasyExperienceRequest;
import com.roadnet.exception.ApiException;
import com.roadnet.model.FeatureFlag;
import com.roadnet.model.User;
import com.roadnet.model.enums.UserStatus;
import com.roadnet.model.fantasy.FantasyCategory;
import com.roadnet.model.fantasy.FantasyExperience;
import com.roadnet.model.fantasy.FantasyInvitation;
import com.roadnet.repository.BlockRelationshipRepository;
import com.roadnet.repository.ConnectionRepository;
import com.roadnet.repository.FeatureFlagRepository;
import com.roadnet.repository.ReportRepository;
import com.roadnet.repository.UserRepository;
import com.roadnet.repository.fantasy.FantasyCategoryRepository;
import com.roadnet.repository.fantasy.FantasyExperienceRepository;
import com.roadnet.repository.fantasy.FantasyInterestRepository;
import com.roadnet.repository.fantasy.FantasyInvitationRepository;
import com.roadnet.repository.fantasy.FantasySavedExperienceRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Focused unit tests for the Fantasy Centre's security-critical rules. Uses
 * mocked repositories (the same convention as {@link DiscoverServiceTest}) so
 * the suite stays fast and does not need a database.
 */
class FantasyServiceTest {

    private FantasyCategoryRepository categories;
    private FantasyExperienceRepository experiences;
    private FantasySavedExperienceRepository saves;
    private FantasyInterestRepository interests;
    private FantasyInvitationRepository invitations;
    private ConnectionRepository connections;
    private BlockRelationshipRepository blocks;
    private UserRepository users;
    private FeatureFlagRepository featureFlags;
    private ReportRepository reports;
    private NotificationService notificationService;
    private AuditService auditService;
    private FantasyService service;

    private User adult;
    private User minor;

    @BeforeEach
    void setUp() {
        categories = mock(FantasyCategoryRepository.class);
        experiences = mock(FantasyExperienceRepository.class);
        saves = mock(FantasySavedExperienceRepository.class);
        interests = mock(FantasyInterestRepository.class);
        invitations = mock(FantasyInvitationRepository.class);
        connections = mock(ConnectionRepository.class);
        blocks = mock(BlockRelationshipRepository.class);
        users = mock(UserRepository.class);
        featureFlags = mock(FeatureFlagRepository.class);
        reports = mock(ReportRepository.class);
        notificationService = mock(NotificationService.class);
        auditService = mock(AuditService.class);
        service = new FantasyService(categories, experiences, saves, interests, invitations,
                connections, blocks, users, featureFlags, reports, notificationService, auditService);

        adult = user(1L, LocalDate.now().minusYears(30));
        adult.setCity("Kigali");
        adult.setFantasyAdultOptin(true);
        minor = user(2L, LocalDate.now().minusYears(12));

        when(connections.findActiveByUserOrderByCreatedAtDesc(anyLong())).thenReturn(List.of());
        when(blocks.findByBlockerUserId(anyLong())).thenReturn(List.of());
        when(blocks.findByBlockedUserId(anyLong())).thenReturn(List.of());
        when(featureFlags.findByKey(any())).thenReturn(Optional.empty());
    }

    private User user(long id, LocalDate dob) {
        User u = new User();
        u.setId(id);
        u.setDob(dob);
        u.setStatus(UserStatus.ACTIVE);
        u.setDisplayName("Member " + id);
        return u;
    }

    private FantasyCategory category(String slug, boolean adultGate, boolean approval) {
        FantasyCategory c = new FantasyCategory();
        c.setId(10L);
        c.setSlug(slug);
        c.setName(slug);
        c.setRequiresAdultGate(adultGate);
        c.setRequiresApproval(approval);
        c.setActive(true);
        return c;
    }

    private FantasyExperience experience(User owner, FantasyCategory cat,
                                         FantasyExperience.FantasyStatus status,
                                         FantasyExperience.FantasyVisibility vis) {
        FantasyExperience e = new FantasyExperience();
        e.setId(100L);
        e.setOwnerId(owner.getId());
        e.setCategory(cat);
        e.setTitle("Test idea");
        e.setDescription("desc");
        e.setIntendedOutcome("outcome");
        e.setStatus(status);
        e.setVisibility(vis);
        return e;
    }

    /** A valid 19-arg request for the given category and visibility. */
    private FantasyExperienceRequest request(String slug, String visibility) {
        return new FantasyExperienceRequest("Title", "Desc", "Outcome", slug, "ONE_TO_ONE",
                null, null, null, null, null, null, null, null, null,
                visibility, null, null, null, true);
    }

    // ---------------------------------------------------------------- adult gate

    @Test
    void browse_is_forbidden_for_a_minor() {
        assertThatThrownBy(() -> service.browse(minor, null, null, null, null, 0, 20))
                .isInstanceOf(ApiException.class)
                .hasFieldOrPropertyWithValue("code", "ADULT_ONLY");
    }

    @Test
    void browse_is_forbidden_without_a_dob_on_file() {
        User noDob = user(3L, null);
        assertThatThrownBy(() -> service.browse(noDob, null, null, null, null, 0, 20))
                .isInstanceOf(ApiException.class)
                .hasFieldOrPropertyWithValue("code", "ADULT_ONLY");
    }

    @Test
    void suspended_adults_are_restricted() {
        adult.setStatus(UserStatus.SUSPENDED);
        assertThatThrownBy(() -> service.browse(adult, null, null, null, null, 0, 20))
                .isInstanceOf(ApiException.class)
                .hasFieldOrPropertyWithValue("code", "ACCOUNT_RESTRICTED");
    }

    // ------------------------------------------------------- category 9 gating

    @Test
    void adult_category_is_hidden_when_the_flag_is_off() {
        // Flag off (default): the category is not even listed.
        when(categories.findByActiveTrueOrderByDisplayOrderAsc()).thenReturn(List.of(category("adult-intimacy", true, true)));
        assertThat(service.listCategories()).isEmpty();
    }

    @Test
    void adult_category_detail_requires_the_flag() {
        FantasyCategory cat = category("adult-intimacy", true, true);
        FantasyExperience e = experience(adult, cat, FantasyExperience.FantasyStatus.PUBLISHED,
                FantasyExperience.FantasyVisibility.PUBLIC);
        when(experiences.findByIdAndDeletedAtIsNull(100L)).thenReturn(Optional.of(e));
        when(featureFlags.findByKey(FantasyService.ADULT_CATEGORY_FLAG)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getDetail(adult, 100L))
                .isInstanceOf(ApiException.class)
                .hasFieldOrPropertyWithValue("code", "CATEGORY_UNAVAILABLE");
    }

    @Test
    void adult_category_detail_requires_explicit_optin() {
        FantasyCategory cat = category("adult-intimacy", true, true);
        FantasyExperience e = experience(adult, cat, FantasyExperience.FantasyStatus.PUBLISHED,
                FantasyExperience.FantasyVisibility.PUBLIC);
        when(experiences.findByIdAndDeletedAtIsNull(100L)).thenReturn(Optional.of(e));
        FeatureFlag flag = new FeatureFlag();
        flag.setKey(FantasyService.ADULT_CATEGORY_FLAG);
        flag.setEnabled(true);
        when(featureFlags.findByKey(FantasyService.ADULT_CATEGORY_FLAG)).thenReturn(Optional.of(flag));

        adult.setFantasyAdultOptin(false);
        assertThatThrownBy(() -> service.getDetail(adult, 100L))
                .isInstanceOf(ApiException.class)
                .hasFieldOrPropertyWithValue("code", "ADULT_OPTIN_REQUIRED");
    }

    @Test
    void create_never_lets_the_adult_category_default_to_public() {
        FantasyCategory cat = category("adult-intimacy", true, true);
        when(categories.findBySlug("adult-intimacy")).thenReturn(Optional.of(cat));
        FeatureFlag flag = new FeatureFlag();
        flag.setKey(FantasyService.ADULT_CATEGORY_FLAG);
        flag.setEnabled(true);
        when(featureFlags.findByKey(FantasyService.ADULT_CATEGORY_FLAG)).thenReturn(Optional.of(flag));
        when(experiences.save(any())).thenAnswer(inv -> inv.getArgument(0));

        var response = service.create(adult, request("adult-intimacy", "PUBLIC"));
        assertThat(response.visibility()).isEqualTo("CONNECTIONS");
    }

    // ---------------------------------------------------------------- ownership

    @Test
    void only_the_owner_can_update_an_experience() {
        FantasyCategory cat = category("adventure-travel", false, false);
        FantasyExperience e = experience(adult, cat, FantasyExperience.FantasyStatus.PUBLISHED,
                FantasyExperience.FantasyVisibility.PUBLIC);
        when(experiences.findByIdAndDeletedAtIsNull(100L)).thenReturn(Optional.of(e));

        User stranger = user(9L, LocalDate.now().minusYears(25));
        FantasyExperienceRequest req = request("adventure-travel", "PUBLIC");

        assertThatThrownBy(() -> service.update(stranger, 100L, req))
                .isInstanceOf(ApiException.class)
                .hasFieldOrPropertyWithValue("code", "NOT_OWNER");
        verify(experiences, never()).save(any());
    }

    @Test
    void only_the_owner_can_invite_people() {
        FantasyCategory cat = category("adventure-travel", false, false);
        FantasyExperience e = experience(adult, cat, FantasyExperience.FantasyStatus.PUBLISHED,
                FantasyExperience.FantasyVisibility.PUBLIC);
        when(experiences.findByIdAndDeletedAtIsNull(100L)).thenReturn(Optional.of(e));

        User stranger = user(9L, LocalDate.now().minusYears(25));
        assertThatThrownBy(() -> service.invite(stranger, 100L, new FantasyInvitationCreateRequest(2L, null)))
                .isInstanceOf(ApiException.class)
                .hasFieldOrPropertyWithValue("code", "NOT_OWNER");
    }

    // --------------------------------------------------------------- visibility

    @Test
    void connections_only_idea_is_not_visible_to_a_stranger() {
        FantasyCategory cat = category("romance-connection", false, false);
        FantasyExperience e = experience(adult, cat, FantasyExperience.FantasyStatus.PUBLISHED,
                FantasyExperience.FantasyVisibility.CONNECTIONS);
        when(experiences.findByIdAndDeletedAtIsNull(100L)).thenReturn(Optional.of(e));
        when(connections.existsActiveConnectionBetween(anyLong(), anyLong())).thenReturn(false);

        User stranger = user(9L, LocalDate.now().minusYears(25));
        assertThatThrownBy(() -> service.getDetail(stranger, 100L))
                .isInstanceOf(ApiException.class)
                .hasFieldOrPropertyWithValue("code", "NOT_VISIBLE");
    }

    @Test
    void private_idea_is_never_visible_to_a_stranger() {
        FantasyCategory cat = category("romance-connection", false, false);
        FantasyExperience e = experience(adult, cat, FantasyExperience.FantasyStatus.PUBLISHED,
                FantasyExperience.FantasyVisibility.PRIVATE);
        when(experiences.findByIdAndDeletedAtIsNull(100L)).thenReturn(Optional.of(e));

        User stranger = user(9L, LocalDate.now().minusYears(25));
        assertThatThrownBy(() -> service.getDetail(stranger, 100L))
                .isInstanceOf(ApiException.class)
                .hasFieldOrPropertyWithValue("code", "NOT_VISIBLE");
    }

    @Test
    void owner_can_always_see_their_own_draft() {
        FantasyCategory cat = category("romance-connection", false, false);
        FantasyExperience e = experience(adult, cat, FantasyExperience.FantasyStatus.DRAFT,
                FantasyExperience.FantasyVisibility.PRIVATE);
        when(experiences.findByIdAndDeletedAtIsNull(100L)).thenReturn(Optional.of(e));
        when(saves.findByUserIdAndExperienceId(anyLong(), anyLong())).thenReturn(Optional.empty());
        when(interests.findByUserIdAndExperienceId(anyLong(), anyLong())).thenReturn(Optional.empty());
        when(interests.countByExperienceIdAndStatus(anyLong(), any())).thenReturn(0L);
        when(users.findById(anyLong())).thenReturn(Optional.empty());

        assertThat(service.getDetail(adult, 100L).isOwner()).isTrue();
    }

    // -------------------------------------------------------------- invitations

    private FantasyExperience publishedPublic() {
        FantasyCategory cat = category("adventure-travel", false, false);
        FantasyExperience e = experience(adult, cat, FantasyExperience.FantasyStatus.PUBLISHED,
                FantasyExperience.FantasyVisibility.PUBLIC);
        when(experiences.findByIdAndDeletedAtIsNull(100L)).thenReturn(Optional.of(e));
        when(experiences.findById(100L)).thenReturn(Optional.of(e));
        return e;
    }

    @Test
    void cannot_invite_yourself() {
        publishedPublic();
        assertThatThrownBy(() -> service.invite(adult, 100L, new FantasyInvitationCreateRequest(adult.getId(), null)))
                .isInstanceOf(ApiException.class)
                .hasFieldOrPropertyWithValue("code", "SELF_INVITE");
    }

    @Test
    void cannot_invite_someone_who_already_declined() {
        publishedPublic();
        User invitee = user(5L, LocalDate.now().minusYears(28));
        when(users.findById(5L)).thenReturn(Optional.of(invitee));
        FantasyInvitation declined = new FantasyInvitation();
        declined.setInviteeId(5L);
        declined.setStatus(FantasyInvitation.FantasyInvitationStatus.DECLINED);
        when(invitations.findByExperienceId(100L)).thenReturn(List.of(declined));

        assertThatThrownBy(() -> service.invite(adult, 100L, new FantasyInvitationCreateRequest(5L, null)))
                .isInstanceOf(ApiException.class)
                .hasFieldOrPropertyWithValue("code", "PREVIOUSLY_DECLINED");
    }

    @Test
    void accepting_requires_the_safety_screen_confirmed() {
        publishedPublic();
        User invitee = user(5L, LocalDate.now().minusYears(28));
        FantasyInvitation inv = new FantasyInvitation();
        inv.setId(7L);
        inv.setExperienceId(100L);
        inv.setInviterId(adult.getId());
        inv.setInviteeId(5L);
        inv.setStatus(FantasyInvitation.FantasyInvitationStatus.PENDING);
        when(invitations.findById(7L)).thenReturn(Optional.of(inv));
        when(users.findById(anyLong())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.respond(invitee, 7L, new FantasyInvitationRespondRequest(true, false)))
                .isInstanceOf(ApiException.class)
                .hasFieldOrPropertyWithValue("code", "CONSENT_REQUIRED");
    }

    @Test
    void accepting_with_consent_records_the_acknowledgement() {
        publishedPublic();
        User invitee = user(5L, LocalDate.now().minusYears(28));
        FantasyInvitation inv = new FantasyInvitation();
        inv.setId(7L);
        inv.setExperienceId(100L);
        inv.setInviterId(adult.getId());
        inv.setInviteeId(5L);
        inv.setStatus(FantasyInvitation.FantasyInvitationStatus.PENDING);
        when(invitations.findById(7L)).thenReturn(Optional.of(inv));
        when(invitations.save(any())).thenAnswer(a -> a.getArgument(0));
        when(users.findById(anyLong())).thenReturn(Optional.empty());

        var result = service.respond(invitee, 7L, new FantasyInvitationRespondRequest(true, true));
        assertThat(result.get("status")).isEqualTo("ACCEPTED");
        assertThat(inv.getConsentConfirmedAt()).isNotNull();
    }

    @Test
    void only_the_invitee_can_respond() {
        publishedPublic();
        FantasyInvitation inv = new FantasyInvitation();
        inv.setId(7L);
        inv.setExperienceId(100L);
        inv.setInviterId(adult.getId());
        inv.setInviteeId(5L);
        inv.setStatus(FantasyInvitation.FantasyInvitationStatus.PENDING);
        when(invitations.findById(7L)).thenReturn(Optional.of(inv));

        User nosy = user(9L, LocalDate.now().minusYears(25));
        assertThatThrownBy(() -> service.respond(nosy, 7L, new FantasyInvitationRespondRequest(true, true)))
                .isInstanceOf(ApiException.class)
                .hasFieldOrPropertyWithValue("code", "NOT_INVITED");
    }

    @Test
    void expired_invitations_cannot_be_accepted() {
        publishedPublic();
        User invitee = user(5L, LocalDate.now().minusYears(28));
        FantasyInvitation inv = new FantasyInvitation();
        inv.setId(7L);
        inv.setExperienceId(100L);
        inv.setInviterId(adult.getId());
        inv.setInviteeId(5L);
        inv.setStatus(FantasyInvitation.FantasyInvitationStatus.PENDING);
        inv.setExpiresAt(LocalDateTime.now().minusDays(1));
        when(invitations.findById(7L)).thenReturn(Optional.of(inv));
        when(invitations.save(any())).thenAnswer(a -> a.getArgument(0));

        assertThatThrownBy(() -> service.respond(invitee, 7L, new FantasyInvitationRespondRequest(true, true)))
                .isInstanceOf(ApiException.class)
                .hasFieldOrPropertyWithValue("code", "EXPIRED");
    }
}
