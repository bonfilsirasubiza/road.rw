package com.roadnet.service;

import com.roadnet.model.enums.NotificationType;
import com.roadnet.repository.BroadcastRepository;
import com.roadnet.repository.NotificationLogRepository;
import com.roadnet.repository.NotificationRepository;
import com.roadnet.repository.NotificationTemplateRepository;
import com.roadnet.repository.UserRepository;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

/**
 * Notifications are only useful if tapping one lands on the screen the event
 * belongs to. These tests guard that contract for every notification type so a
 * newly added type cannot silently become a dead end.
 */
class NotificationActionTest {

    private final NotificationService service = new NotificationService(
            mock(NotificationRepository.class),
            mock(NotificationTemplateRepository.class),
            mock(BroadcastRepository.class),
            mock(NotificationLogRepository.class),
            mock(AuditService.class),
            mock(ChatEventService.class),
            mock(UserRepository.class),
            mock(MailService.class));

    @Test
    void everyNotificationTypeHasAUsableInAppDestination() {
        for (NotificationType type : NotificationType.values()) {
            String url = service.defaultActionUrl(type);

            assertThat(url)
                    .as("default destination for %s", type)
                    .isNotBlank()
                    .startsWith("/")
                    .doesNotStartWith("//")
                    .doesNotContain("://");
        }
    }

    @Test
    void anUnknownTypeFallsBackToTheNotificationListInsteadOfBreaking() {
        assertThat(service.defaultActionUrl(null)).isEqualTo("/notifications");
    }

    @Test
    void messageNotificationsOpenTheExactConversation() {
        assertThat(NotificationAction.chat(77L)).isEqualTo("/connection?connection=77");
    }

    @Test
    void memberNotificationsOpenThatMembersPublicProfile() {
        assertThat(NotificationAction.member(5L)).isEqualTo("/member/5");
    }

    @Test
    void nullIdentifiersDegradeToTheListScreenInsteadOfMalformedUrls() {
        assertThat(NotificationAction.chat(null)).isEqualTo("/connection");
        assertThat(NotificationAction.member(null)).isEqualTo("/discover");
        assertThat(NotificationAction.introduction(null)).isEqualTo("/introduction");
        assertThat(NotificationAction.moment(null)).isEqualTo("/moments");
        assertThat(NotificationAction.roadEvent(null)).isEqualTo("/rewards/events");
        assertThat(NotificationAction.roadCard(null)).isEqualTo("/rewards/cards");
        assertThat(NotificationAction.experience(null)).isEqualTo("/experiences");
        assertThat(NotificationAction.cityHub(null)).isEqualTo("/hubs");
        assertThat(NotificationAction.cityHub("   ")).isEqualTo("/hubs");
    }

    @Test
    void cityHubNamesAreEncodedWithoutBreakingTheRoute() {
        assertThat(NotificationAction.cityHub("Kigali")).isEqualTo("/hubs?city=Kigali");
        assertThat(NotificationAction.cityHub("New York")).isEqualTo("/hubs?city=New+York");
    }
}
