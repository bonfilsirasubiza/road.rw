package com.roadnet.service.gmail;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.roadnet.dto.GmailMessageSummary;
import com.roadnet.exception.ApiException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.IOException;
import java.nio.file.Path;
import java.time.Instant;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowable;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class GmailInboxServiceTest {

    @TempDir
    Path tempDir;

    private final GmailApiGateway gateway = mock(GmailApiGateway.class);
    private GmailInboxProperties props;
    private GmailTokenStore tokenStore;
    private GmailInboxService service;

    @BeforeEach
    void setUp() {
        props = new GmailInboxProperties();
        props.setEnabled(true);
        props.setClientId("apps.googleusercontent.com");
        props.setClientSecret("client-secret-value");
        props.setTokenFile(tempDir.resolve("token").toString());
        tokenStore = new GmailTokenStore(props);
        service = new GmailInboxService(props, gateway, tokenStore);
    }

    private void authorize() {
        tokenStore.storeRefreshToken("topsecret-refresh-token");
    }

    @Test
    void disabledFeatureAnswers503AndNeverCallsGateway() throws Exception {
        props.setEnabled(false);
        authorize();
        Throwable thrown = catchThrowable(() -> service.listInbox(5));
        assertThat(thrown).isInstanceOf(ApiException.class);
        assertThat(((ApiException) thrown).getStatus().value()).isEqualTo(503);
        assertThat(thrown.getMessage()).doesNotContain("topsecret-refresh-token");
        verify(gateway, never()).listRecent(anyInt());
    }

    @Test
    void missingOAuthClientAnswers503() throws Exception {
        props.setClientId("");
        authorize();
        Throwable thrown = catchThrowable(() -> service.listInbox(5));
        assertThat(((ApiException) thrown).getStatus().value()).isEqualTo(503);
        assertThat(thrown.getMessage()).contains("GOOGLE_GMAIL_CLIENT_ID");
        verify(gateway, never()).listRecent(anyInt());
    }

    @Test
    void missingAuthorizationAnswers503WithConsentGuidance() {
        Throwable thrown = catchThrowable(() -> service.listInbox(5));
        assertThat(((ApiException) thrown).getStatus().value()).isEqualTo(503);
        assertThat(thrown.getMessage()).contains("/api/admin/gmail/oauth/start");
    }

    @Test
    void listInboxReturnsMessagesAndClampsMax() throws Exception {
        authorize();
        GmailMessageSummary message = new GmailMessageSummary(
                "id1", "Verify your ROAD.rw email", "musabendemichel@gmail.com",
                "user@example.com", "date", "Code 483 920", true, Instant.parse("2026-09-15T10:00:00Z"));
        when(gateway.listRecent(100)).thenReturn(List.of(message));

        List<GmailMessageSummary> result = service.listInbox(2_000_000);

        assertThat(result).hasSize(1);
        assertThat(result.get(0).subject()).isEqualTo("Verify your ROAD.rw email");
        verify(gateway).listRecent(100);
    }

    @Test
    void listInboxUsesDefaultMaxWhenUnspecified() throws Exception {
        authorize();
        when(gateway.listRecent(20)).thenReturn(List.of());
        service.listInbox(0);
        verify(gateway).listRecent(20);
    }

    @Test
    void getMessageReturnsSummary() throws Exception {
        authorize();
        GmailMessageSummary message = new GmailMessageSummary("abc", "subject", "from", "to", "date", "snippet", false, null);
        when(gateway.get("abc")).thenReturn(message);
        assertThat(service.getMessage("abc").id()).isEqualTo("abc");
    }

    @Test
    void blankMessageIdAnswers400() {
        authorize();
        Throwable thrown = catchThrowable(() -> service.getMessage("   "));
        assertThat(((ApiException) thrown).getStatus().value()).isEqualTo(400);
    }

    @Test
    void networkFailureMapsTo502WithoutLeakingToken() throws Exception {
        authorize();
        when(gateway.listRecent(anyInt())).thenThrow(new IOException("network down: topsecret-refresh-token"));
        Throwable thrown = catchThrowable(() -> service.listInbox(5));
        assertThat(((ApiException) thrown).getStatus().value()).isEqualTo(502);
        assertThat(thrown.getMessage()).doesNotContain("topsecret-refresh-token");
        assertThat(thrown.getMessage()).doesNotContain("client-secret-value");
    }

    @Test
    void stateFailureMapsTo503WithoutLeakingToken() throws Exception {
        authorize();
        when(gateway.listRecent(anyInt())).thenThrow(new IllegalStateException("bad state: topsecret-refresh-token"));
        Throwable thrown = catchThrowable(() -> service.listInbox(5));
        assertThat(((ApiException) thrown).getStatus().value()).isEqualTo(503);
        assertThat(thrown.getMessage()).doesNotContain("topsecret-refresh-token");
    }

    @Test
    void beginOAuthReturnsConsentUrlWhileNeverExposingClientSecret() throws Exception {
        when(gateway.authorizationUrl())
                .thenReturn("https://accounts.google.com/o/oauth2/auth?client_id=apps.googleusercontent.com&scope=gmail.readonly");
        Map<String, Object> result = service.beginOAuth();
        assertThat(result).containsKey("authUrl");
        assertThat(result.get("redirectUri")).isEqualTo("http://localhost:8089/callback");
        assertThat(result.values()).noneMatch(v -> String.valueOf(v).contains("client-secret-value"));
    }

    @Test
    void completeOAuthStoresTokenServerSideAndNeverReturnsIt() throws Exception {
        when(gateway.exchangeCode("the-code")).thenReturn("supersecret-refresh-token");
        Map<String, Object> result = service.completeOAuth("the-code");
        assertThat(result.get("status")).isEqualTo("connected");
        assertThat(new ObjectMapper().writeValueAsString(result)).doesNotContain("supersecret-refresh-token");
        assertThat(tokenStore.loadRefreshToken()).isEqualTo("supersecret-refresh-token");
        assertThat(service.status().get("authorized")).isEqualTo(Boolean.TRUE);
    }

    @Test
    void completeOAuthRequiresCode() throws Exception {
        authorize();
        Throwable thrown = catchThrowable(() -> service.completeOAuth(null));
        assertThat(((ApiException) thrown).getStatus().value()).isEqualTo(400);
        verify(gateway, never()).exchangeCode(anyString());
    }

    @Test
    void statusRevealsReadinessBooleansOnly() {
        Map<String, Object> status = service.status();
        assertThat(status.get("enabled")).isEqualTo(Boolean.TRUE);
        assertThat(status.get("oauthClientConfigured")).isEqualTo(Boolean.TRUE);
        assertThat(status.get("authorized")).isEqualTo(Boolean.FALSE);
        assertThat(status.get("scope")).isEqualTo("https://www.googleapis.com/auth/gmail.readonly");
        assertThat(status.get("readOnly")).isEqualTo(Boolean.TRUE);
        assertThat(status.toString()).doesNotContain("client-secret-value");
    }
}