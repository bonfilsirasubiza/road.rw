package com.roadnet.service.gmail;

import com.google.api.services.gmail.model.ListMessagesResponse;
import com.google.api.services.gmail.model.Message;
import com.google.api.services.gmail.model.MessagePart;
import com.google.api.services.gmail.model.MessagePartHeader;
import com.roadnet.dto.GmailMessageSummary;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class GmailApiGatewayTest {

    private Message messageWith(String id, String subject, String from) {
        Message message = new Message();
        message.setId(id);
        message.setSnippet("Code 483 920");
        message.setLabelIds(List.of("UNREAD"));
        message.setInternalDate(1757959200000L);
        MessagePart payload = new MessagePart();
        payload.setHeaders(List.of(
                new MessagePartHeader().setName("Subject").setValue(subject),
                new MessagePartHeader().setName("From").setValue(from),
                new MessagePartHeader().setName("To").setValue("user@example.com"),
                new MessagePartHeader().setName("Date").setValue("Tue, 15 Sep 2026 10:00:00 -0700")));
        message.setPayload(payload);
        return message;
    }

    @Test
    void mapsMessageHeadersFlagsAndTimestamp() {
        GmailMessageSummary summary = GmailApiGatewayImpl.toSummary(
                messageWith("abc", "Verify your ROAD.rw email", "ROAD.rw <musabendemichel@gmail.com>"));
        assertThat(summary.id()).isEqualTo("abc");
        assertThat(summary.subject()).isEqualTo("Verify your ROAD.rw email");
        assertThat(summary.from()).isEqualTo("ROAD.rw <musabendemichel@gmail.com>");
        assertThat(summary.to()).isEqualTo("user@example.com");
        assertThat(summary.snippet()).isEqualTo("Code 483 920");
        assertThat(summary.unread()).isTrue();
        assertThat(summary.receivedAt()).isEqualTo(Instant.ofEpochMilli(1757959200000L));
    }

    @Test
    void toleratesMessagesWithoutPayloadOrHeaders() {
        Message bare = new Message().setId("x").setLabelIds(List.of("READ"));
        GmailMessageSummary summary = GmailApiGatewayImpl.toSummary(bare);
        assertThat(summary.id()).isEqualTo("x");
        assertThat(summary.subject()).isNull();
        assertThat(summary.unread()).isFalse();
        assertThat(summary.receivedAt()).isNull();
    }

    @Test
    void mapsNullMessageToListNullSafe() {
        assertThat(GmailApiGatewayImpl.toSummaries(null)).isEmpty();
        assertThat(GmailApiGatewayImpl.toSummaries(new ListMessagesResponse())).isEmpty();
    }

    @Test
    void mapsMessageListsInOrder() {
        ListMessagesResponse response = new ListMessagesResponse()
                .setMessages(List.of(messageWith("1", "s1", "a"), messageWith("2", "s2", "b")));
        assertThat(GmailApiGatewayImpl.toSummaries(response))
                .hasSize(2)
                .extracting(GmailMessageSummary::id)
                .containsExactly("1", "2");
    }

    @Test
    void authorizationUrlUsesMinimalReadonlyScopeAndOfflineToken() {
        GmailInboxProperties props = new GmailInboxProperties();
        props.setClientId("client-123.apps.googleusercontent.com");
        props.setClientSecret("secret");
        GmailApiGatewayImpl gateway = new GmailApiGatewayImpl(props, new GmailTokenStore(props));

        String url = gateway.authorizationUrl();

        assertThat(url).startsWith("https://accounts.google.com/o/oauth2/auth");
        assertThat(url).contains("client_id=client-123.apps.googleusercontent.com");
        assertThat(url).contains("gmail.readonly");
        assertThat(url).contains("access_type=offline");
        assertThat(url).doesNotContain("client_secret");
        assertThat(url).doesNotContain("gmail.modify");
        assertThat(url).doesNotContain("gmail.compose");
    }
}