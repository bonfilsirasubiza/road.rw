package com.roadnet.service.gmail;

import com.google.api.client.googleapis.auth.oauth2.GoogleAuthorizationCodeRequestUrl;
import com.google.api.client.googleapis.auth.oauth2.GoogleAuthorizationCodeTokenRequest;
import com.google.api.client.googleapis.auth.oauth2.GoogleCredential;
import com.google.api.client.googleapis.auth.oauth2.GoogleTokenResponse;
import com.google.api.client.googleapis.javanet.GoogleNetHttpTransport;
import com.google.api.client.http.HttpRequest;
import com.google.api.client.http.HttpRequestInitializer;
import com.google.api.client.http.HttpTransport;
import com.google.api.client.json.JsonFactory;
import com.google.api.client.json.jackson2.JacksonFactory;
import com.google.api.services.gmail.Gmail;
import com.google.api.services.gmail.GmailScopes;
import com.google.api.services.gmail.model.ListMessagesResponse;
import com.google.api.services.gmail.model.Message;
import com.google.api.services.gmail.model.MessagePartHeader;
import com.roadnet.dto.GmailMessageSummary;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/**
 * Gmail API client behind {@link GmailApiGateway}. Uses OAuth 2.0 with the
 * minimum scope {@code gmail.readonly} and never uses the account password.
 *
 * <p>Every call builds a fresh short-lived credential from the stored refresh
 * token, so no access token is ever persisted and concurrent calls stay safe.
 * Errors are surfaced as {@link IOException} subclasses; the service layer maps
 * them to safe, credential-free messages.
 */
@Service
public class GmailApiGatewayImpl implements GmailApiGateway {

    private static final String SCOPE = GmailScopes.GMAIL_READONLY;
    private static final JsonFactory JSON_FACTORY = JacksonFactory.getDefaultInstance();

    private static volatile HttpTransport cachedTransport;

    private final GmailInboxProperties props;
    private final GmailTokenStore tokenStore;

    public GmailApiGatewayImpl(GmailInboxProperties props, GmailTokenStore tokenStore) {
        this.props = props;
        this.tokenStore = tokenStore;
    }

    @Override
    public List<GmailMessageSummary> listRecent(int max) throws IOException {
        Gmail gmail = buildGmailClient();
        ListMessagesResponse response = gmail.users().messages().list(props.getUser())
                .setQ("in:inbox")
                .setMaxResults((long) max)
                .execute();
        return toSummaries(response);
    }

    @Override
    public GmailMessageSummary get(String id) throws IOException {
        Gmail gmail = buildGmailClient();
        Message message = gmail.users().messages().get(props.getUser(), id)
                .setFormat("metadata")
                .setMetadataHeaders(List.of("Subject", "From", "To", "Date"))
                .execute();
        return toSummary(message);
    }

    @Override
    public String authorizationUrl() {
        return authorizationUrl(null);
    }

    @Override
    public String authorizationUrl(String state) {
        GoogleAuthorizationCodeRequestUrl url = new GoogleAuthorizationCodeRequestUrl(
                props.getClientId(), props.getRedirectUri(), List.of(SCOPE))
                .setAccessType("offline")
                .setApprovalPrompt("force");
        if (state != null && !state.isBlank()) {
            url.setState(state);
        }
        return url.build();
    }

    @Override
    public String exchangeCode(String code) throws IOException {
        GoogleTokenResponse response = new GoogleAuthorizationCodeTokenRequest(
                transport(), JSON_FACTORY, props.getClientId(), props.getClientSecret(),
                code, props.getRedirectUri())
                .execute();
        String refreshToken = response.getRefreshToken();
        if (refreshToken == null || refreshToken.isBlank()) {
            throw new IllegalStateException(
                    "Google did not return a refresh token (access_type=offline was rejected). "
                            + "Revoke access on the account and run the consent flow again.");
        }
        return refreshToken.trim();
    }

    private Gmail buildGmailClient() {
        String refreshToken = tokenStore.loadRefreshToken();
        if (refreshToken == null) {
            throw new IllegalStateException("No Gmail refresh token available");
        }
        try {
            GoogleCredential credential = new GoogleCredential.Builder()
                    .setTransport(transport())
                    .setJsonFactory(JSON_FACTORY)
                    .setClientSecrets(props.getClientId(), props.getClientSecret())
                    .build()
                    .setRefreshToken(refreshToken);
            credential.refreshToken();
            return new Gmail.Builder(transport(), JSON_FACTORY, timeout(credential))
                    .setApplicationName(props.getAppName())
                    .build();
        } catch (IOException ex) {
            throw new IllegalStateException("Gmail OAuth setup failed", ex);
        }
    }

    private HttpRequestInitializer timeout(GoogleCredential credential) {
        return (HttpRequest request) -> {
            credential.initialize(request);
            request.setConnectTimeout((int) props.getTimeoutMillis());
            request.setReadTimeout((int) props.getTimeoutMillis());
        };
    }

    private static HttpTransport transport() throws IOException {
        if (cachedTransport == null) {
            synchronized (GmailApiGatewayImpl.class) {
                if (cachedTransport == null) {
                    try {
                        cachedTransport = GoogleNetHttpTransport.newTrustedTransport();
                    } catch (java.security.GeneralSecurityException ex) {
                        throw new IllegalStateException("Cannot build trusted Gmail transport", ex);
                    }
                }
            }
        }
        return cachedTransport;
    }

    // ------------------------------------------------------------------ mapping

    /** Package-private for unit tests (no network involved). */
    static List<GmailMessageSummary> toSummaries(ListMessagesResponse response) {
        List<GmailMessageSummary> result = new ArrayList<>();
        if (response == null || response.getMessages() == null) {
            return result;
        }
        for (Message message : response.getMessages()) {
            result.add(toSummary(message));
        }
        return result;
    }

    /** Package-private for unit tests. */
    static GmailMessageSummary toSummary(Message message) {
        if (message == null) {
            return null;
        }
        return new GmailMessageSummary(
                message.getId(),
                header(message, "Subject"),
                header(message, "From"),
                header(message, "To"),
                header(message, "Date"),
                message.getSnippet(),
                message.getLabelIds() != null && message.getLabelIds().contains("UNREAD"),
                message.getInternalDate() == null ? null : Instant.ofEpochMilli(message.getInternalDate()));
    }

    private static String header(Message message, String name) {
        if (message.getPayload() == null || message.getPayload().getHeaders() == null) {
            return null;
        }
        for (MessagePartHeader header : message.getPayload().getHeaders()) {
            if (name.equalsIgnoreCase(header.getName())) {
                return header.getValue();
            }
        }
        return null;
    }
}