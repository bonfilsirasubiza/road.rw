package com.roadnet.service.gmail;

import com.roadnet.dto.GmailMessageSummary;
import com.roadnet.exception.ApiException;
import com.google.api.client.googleapis.json.GoogleJsonResponseException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Orchestrates secure, read-only Gmail inbox access for admins.
 *
 * <p>Responsibilities: feature/configuration/authorization guards, safe error
 * mapping (credentials and tokens never reach messages, logs, or API bodies),
 * page-size clamping, and the OAuth consent lifecycle.
 */
@Service
public class GmailInboxService {

    private static final Logger log = LoggerFactory.getLogger(GmailInboxService.class);

    private final GmailInboxProperties props;
    private final GmailApiGateway gateway;
    private final GmailTokenStore tokenStore;
    private final GmailCallbackServer callbackServer;

    /** Legacy (unit-test) constructor - no localhost callback capture. */
    public GmailInboxService(GmailInboxProperties props, GmailApiGateway gateway, GmailTokenStore tokenStore) {
        this(props, gateway, tokenStore, null);
    }

    @Autowired
    public GmailInboxService(GmailInboxProperties props, GmailApiGateway gateway, GmailTokenStore tokenStore,
                             GmailCallbackServer callbackServer) {
        this.props = props;
        this.gateway = gateway;
        this.tokenStore = tokenStore;
        this.callbackServer = callbackServer;
    }

    // ------------------------------------------------------------------ status

    /** Never exposes secrets - only booleans describing readiness. */
    public Map<String, Object> status() {
        Map<String, Object> status = new LinkedHashMap<>();
        status.put("enabled", props.isEnabled());
        status.put("oauthClientConfigured", props.isOAuthClientConfigured());
        status.put("authorized", tokenStore.isAuthorized());
        status.put("scope", "https://www.googleapis.com/auth/gmail.readonly");
        status.put("readOnly", true);
        return status;
    }

    // --------------------------------------------------------------- inbox read

    public List<GmailMessageSummary> listInbox(int requestedMax) {
        ensureEnabled();
        ensureOAuthClientConfigured();
        ensureAuthorized();
        int max = Math.min(Math.max(requestedMax <= 0 ? props.getDefaultMax() : requestedMax, 1), props.getMaxMax());
        return call(() -> gateway.listRecent(max), "list-messages");
    }

    public GmailMessageSummary getMessage(String id) {
        ensureEnabled();
        ensureOAuthClientConfigured();
        ensureAuthorized();
        if (id == null || id.isBlank()) {
            throw new ApiException("Message id is required", HttpStatus.BAD_REQUEST);
        }
        return call(() -> gateway.get(id.trim()), "get-message");
    }

    // --------------------------------------------------------------- oauth flow

    /**
     * Returns the Google consent URL. No token is generated or exposed here.
     * With the localhost callback listener wired in, it is started first so the
     * browser redirect can be captured automatically; otherwise the admin
     * pastes the code returned by the redirect.
     */
    public Map<String, Object> beginOAuth() {
        ensureEnabled();
        ensureOAuthClientConfigured();
        if (callbackServer != null) {
            return beginLoopbackOAuth();
        }
        String authUrl = call(gateway::authorizationUrl, "oauth-start");
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("authUrl", authUrl);
        result.put("redirectUri", props.getRedirectUri());
        result.put("note", "Open the URL, sign in as musabendemichel@gmail.com, grant gmail.readonly, "
                + "then paste the code from the redirect into POST /api/admin/gmail/oauth/callback.");
        return result;
    }

    private Map<String, Object> beginLoopbackOAuth() {
        if (!props.isLoopbackRedirect()) {
            log.warn("[GMAIL] redirect URI '{}' is not a loopback URI - localhost OAuth callback requires http://localhost:<port>/<path>",
                    props.getRedirectUri());
            throw new ApiException(
                    "roadnet.gmail.redirect-uri must be a loopback URI such as http://localhost:"
                            + props.getOauthPort() + props.getOauthPath()
                            + ". Set GOOGLE_GMAIL_REDIRECT_URI to the exact URI registered in Google Cloud.",
                    HttpStatus.INTERNAL_SERVER_ERROR);
        }
        int port = props.getOauthPort();
        String path = props.getOauthPath();
        String state;
        try {
            state = callbackServer.start(port, path);
        } catch (IOException ex) {
            log.warn("[GMAIL] cannot bind OAuth callback listener on 127.0.0.1:{}: {}", port, ex.getMessage());
            throw new ApiException(
                    "Could not start the Gmail OAuth callback listener on " + props.loopbackRedirectUri()
                            + ". The port is busy - set GOOGLE_GMAIL_OAUTH_PORT to a free port and ensure it matches "
                            + "the redirect URI registered in Google Cloud.",
                    HttpStatus.SERVICE_UNAVAILABLE);
        }
        String authUrl = call(() -> gateway.authorizationUrl(state), "oauth-start");
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("authUrl", authUrl);
        result.put("redirectUri", props.loopbackRedirectUri());
        result.put("port", port);
        result.put("note", "Open the URL in a browser that can reach " + props.loopbackRedirectUri()
                + ", sign in as musabendemichel@gmail.com, and grant gmail.readonly. After consenting, Google "
                + "redirects to the callback which this server captures automatically. Then POST {} to "
                + "/api/admin/gmail/oauth/callback (no code needed) to finish.");
        return result;
    }

    /**
     * Completes the consent flow: exchanges the code (either posted directly or
     * captured earlier by the localhost callback) for a refresh token and
     * persists it server-side. The token is never returned to the caller.
     */
    public Map<String, Object> completeOAuth(String code) {
        ensureEnabled();
        ensureOAuthClientConfigured();
        String resolvedCode = (code == null || code.isBlank()) ? null : code.trim();
        if (resolvedCode == null && callbackServer != null) {
            log.info("[GMAIL] awaiting authorization code captured by the localhost callback...");
            resolvedCode = callbackServer.awaitCode(props.getOauthWaitMillis());
        }
        if (resolvedCode == null || resolvedCode.isBlank()) {
            throw new ApiException(
                    "Authorization code is required, or the browser callback timed out. Run the consent flow again.",
                    HttpStatus.BAD_REQUEST);
        }
        String exchangeCode = resolvedCode;
        String refreshToken = call(() -> gateway.exchangeCode(exchangeCode), "oauth-exchange");
        tokenStore.storeRefreshToken(refreshToken);
        if (callbackServer != null) {
            callbackServer.stop();
        }
        log.info("[GMAIL] OAuth consent completed; refresh token stored server-side (never returned)");
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("status", "connected");
        result.put("message", "Gmail inbox connected in read-only mode for musabendemichel@gmail.com.");
        result.put("scope", "https://www.googleapis.com/auth/gmail.readonly");
        return result;
    }

    // ------------------------------------------------------------------ guards

    private void ensureEnabled() {
        if (!props.isEnabled()) {
            throw new ApiException(
                    "Gmail inbox integration is disabled. Set roadnet.gmail.enabled=true (GMAIL_INBOX_ENABLED).",
                    HttpStatus.SERVICE_UNAVAILABLE);
        }
    }

    private void ensureOAuthClientConfigured() {
        if (!props.isOAuthClientConfigured()) {
            throw new ApiException(
                    "Gmail OAuth client is not configured. Set GOOGLE_GMAIL_CLIENT_ID and GOOGLE_GMAIL_CLIENT_SECRET.",
                    HttpStatus.SERVICE_UNAVAILABLE);
        }
    }

    private void ensureAuthorized() {
        if (!tokenStore.isAuthorized()) {
            throw new ApiException(
                    "Gmail inbox is not connected yet. Run POST /api/admin/gmail/oauth/start and complete the consent flow.",
                    HttpStatus.SERVICE_UNAVAILABLE);
        }
    }

    // ------------------------------------------------------------- error safety

    /**
     * Runs a Gmail operation and maps failures to safe HTTP errors. The refresh
     * token and client secret never appear in messages: token values are never
     * interpolated, and Google's transport-level errors are reduced to a
     * category + optional Google status code.
     */
    @FunctionalInterface
    private interface ThrowingSupplier<T> {
        T get() throws Exception;
    }

    private <T> T call(ThrowingSupplier<T> operation, String action) {
        try {
            return operation.get();
        } catch (ApiException ex) {
            throw ex;
        } catch (GoogleJsonResponseException ex) {
            int code = ex.getStatusCode();
            String googleMessage = ex.getDetails() == null || ex.getDetails().getErrors() == null
                    || ex.getDetails().getErrors().isEmpty()
                    ? "request was rejected"
                    : ex.getDetails().getErrors().get(0).getMessage();
            log.warn("[GMAIL] API error action={} statusCode={}: {}", action, code, sanitize(googleMessage));
            throw new ApiException("Gmail API request failed (" + action + "). " + sanitize(googleMessage),
                    HttpStatus.BAD_GATEWAY);
        } catch (IOException ex) {
            log.warn("[GMAIL] transport error action={}: {}", action, sanitize(ex.getMessage()));
            throw new ApiException("Gmail API request failed (" + action + ") - network/transport error.",
                    HttpStatus.BAD_GATEWAY);
        } catch (IllegalStateException ex) {
            log.warn("[GMAIL] state error action={}: {}", action, sanitize(ex.getMessage()));
            throw new ApiException(
                    "Gmail integration is in an inconsistent state (" + action + ") - re-run the OAuth consent flow.",
                    HttpStatus.SERVICE_UNAVAILABLE);
        } catch (RuntimeException ex) {
            log.error("[GMAIL] unexpected error action={}", action, ex);
            throw new ApiException("Gmail integration error (" + action + ") - please try again.",
                    HttpStatus.BAD_GATEWAY);
        } catch (Exception ex) {
            log.error("[GMAIL] unexpected error action={}", action, ex);
            throw new ApiException("Gmail integration error (" + action + ") - please try again.",
                    HttpStatus.BAD_GATEWAY);
        }
    }

    /**
     * Removes characters that could smuggle line breaks or markup, and caps
     * length, so crafted external error text cannot inject content. Does not
     * reference token/secret values.
     */
    private String sanitize(String raw) {
        if (raw == null || raw.isBlank()) {
            return "The request was rejected.";
        }
        String clean = raw.replaceAll("[\\r\\n\\t\\u0000]", " ").trim();
        if (clean.length() > 180) {
            clean = clean.substring(0, 180) + "…";
        }
        return clean;
    }
}