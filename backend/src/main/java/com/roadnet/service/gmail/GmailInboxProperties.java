package com.roadnet.service.gmail;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Read-only Gmail inbox configuration ({@code roadnet.gmail.*}). All secrets
 * (client secret, refresh token) come from the environment or the server-side
 * token file - never from code or API responses, and never committed.
 *
 * <p>Uses OAuth 2.0 with the minimum Gmail scope
 * {@code https://www.googleapis.com/auth/gmail.readonly}; the Gmail account
 * password is never used.
 */
@ConfigurationProperties(prefix = "roadnet.gmail")
public class GmailInboxProperties {

    /** Master switch. When false every inbox feature answers HTTP 503. */
    private boolean enabled = false;

    /** Google Cloud OAuth 2.0 client ID. */
    private String clientId = "";

    /** Google Cloud OAuth 2.0 client secret. */
    private String clientSecret = "";

    /** Optional refresh token supplied directly via the environment. */
    private String refreshToken = "";

    /**
     * OAuth redirect URI registered in Google Cloud for this client. The runtime
     * default (application.properties) is the supported loopback URI
     * {@code http://localhost:8089/callback}. The default below matches it; the
     * legacy out-of-band flow is never used. Production configuration or the
     * {@code GOOGLE_GMAIL_REDIRECT_URI} environment variable always overrides it.
     */
    private String redirectUri = "http://localhost:8089/callback";

    /** Server-side file holding the refresh token granted by the OAuth flow. */
    private String tokenFile = ".roadnet-gmail-token";

    private String appName = "ROAD.rw";

    /** Gmail API user id; "me" = the authorized account (musabendemichel@gmail.com). */
    private String user = "me";

    /** Default page size for /inbox when no max is given. */
    private int defaultMax = 20;

    /** Hard cap on page size; larger requests are clamped. */
    private int maxMax = 100;

    /** Connect/read timeout for Gmail API calls, in milliseconds. */
    private long timeoutMillis = 20000;

    /** Loopback port for the localhost OAuth 2.0 callback listener. */
    private int oauthPort = 8089;

    /** Loopback host used for the OAuth redirect URI (must resolve to this machine). */
    private String oauthHost = "localhost";

    /** Path (on the loopback server) that Google redirects to after consent. */
    private String oauthPath = "/callback";

    /** How long the callback listener waits for the browser redirect before giving up, in ms. */
    private long oauthWaitMillis = 120000;

    public boolean isEnabled() { return enabled; }
    public void setEnabled(boolean enabled) { this.enabled = enabled; }

    public String getClientId() { return clientId; }
    public void setClientId(String clientId) { this.clientId = clientId; }

    public String getClientSecret() { return clientSecret; }
    public void setClientSecret(String clientSecret) { this.clientSecret = clientSecret; }

    public String getRefreshToken() { return refreshToken; }
    public void setRefreshToken(String refreshToken) { this.refreshToken = refreshToken; }

    public String getRedirectUri() { return redirectUri; }
    public void setRedirectUri(String redirectUri) { this.redirectUri = redirectUri; }

    public String getTokenFile() { return tokenFile; }
    public void setTokenFile(String tokenFile) { this.tokenFile = tokenFile; }

    public String getAppName() { return appName; }
    public void setAppName(String appName) { this.appName = appName; }

    public String getUser() { return user; }
    public void setUser(String user) { this.user = user; }

    public int getDefaultMax() { return defaultMax; }
    public void setDefaultMax(int defaultMax) { this.defaultMax = defaultMax; }

    public int getMaxMax() { return maxMax; }
    public void setMaxMax(int maxMax) { this.maxMax = maxMax; }

    public long getTimeoutMillis() { return timeoutMillis; }
    public void setTimeoutMillis(long timeoutMillis) { this.timeoutMillis = timeoutMillis; }

    public int getOauthPort() { return oauthPort; }
    public void setOauthPort(int oauthPort) { this.oauthPort = oauthPort; }

    public String getOauthHost() { return oauthHost; }
    public void setOauthHost(String oauthHost) { this.oauthHost = oauthHost; }

    public String getOauthPath() { return oauthPath; }
    public void setOauthPath(String oauthPath) { this.oauthPath = oauthPath; }

    public long getOauthWaitMillis() { return oauthWaitMillis; }
    public void setOauthWaitMillis(long oauthWaitMillis) { this.oauthWaitMillis = oauthWaitMillis; }

    /** Loopback redirect URI built from the loopback host/port/path settings. */
    public String loopbackRedirectUri() {
        String path = oauthPath;
        if (path == null || path.isBlank() || "/".equals(path)) {
            path = "";
        } else if (!path.startsWith("/")) {
            path = "/" + path;
        }
        return "http://" + (oauthHost == null || oauthHost.isBlank() ? "localhost" : oauthHost) + ":" + oauthPort + path;
    }

    /** True when the configured redirect URI is a supported loopback URI. */
    public boolean isLoopbackRedirect() {
        return redirectUri != null
                && (redirectUri.startsWith("http://localhost:")
                || redirectUri.startsWith("http://127.0.0.1:")
                || redirectUri.startsWith("http://[::1]:"));
    }

    /** True when enough OAuth client config is present to start the consent flow. */
    public boolean isOAuthClientConfigured() {
        return isNotBlank(clientId) && isNotBlank(clientSecret);
    }

    private boolean isNotBlank(String value) {
        return value != null && !value.isBlank();
    }
}