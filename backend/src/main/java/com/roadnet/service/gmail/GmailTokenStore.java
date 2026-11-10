package com.roadnet.service.gmail;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.PosixFilePermission;
import java.util.LinkedHashSet;

/**
 * Secure server-side storage for the Gmail OAuth refresh token.
 *
 * <p>The refresh token is read from (in order): the configured environment value
 * ({@code GOOGLE_GMAIL_REFRESH_TOKEN}) or the server-side token file written by
 * the OAuth consent flow. The token is never logged, never returned through the
 * API, and the token file is restricted to the owner where the filesystem
 * supports POSIX permissions.
 */
@Service
public class GmailTokenStore {

    private static final Logger log = LoggerFactory.getLogger(GmailTokenStore.class);

    private final GmailInboxProperties props;

    public GmailTokenStore(GmailInboxProperties props) {
        this.props = props;
    }

    /**
     * @return the refresh token, or {@code null} when neither the environment
     *         value nor the token file holds one.
     */
    public String loadRefreshToken() {
        if (isNotBlank(props.getRefreshToken())) {
            return props.getRefreshToken().trim();
        }
        String fileValue = readTokenFile();
        if (fileValue != null) {
            log.info("[GMAIL] loaded refresh token from {}", props.getTokenFile());
            return fileValue;
        }
        return null;
    }

    /** True when a usable refresh token is available. */
    public boolean isAuthorized() {
        return loadRefreshToken() != null;
    }

    /**
     * Persists the refresh token to the server-side token file so it survives
     * restarts without ever being returned to the client.
     */
    public void storeRefreshToken(String token) {
        if (!isNotBlank(token)) {
            throw new IllegalArgumentException("Cannot store a blank refresh token");
        }
        String clean = token.trim();
        Path path = Path.of(props.getTokenFile());
        try {
            Path parent = path.toAbsolutePath().getParent();
            if (parent != null) {
                Files.createDirectories(parent);
            }
            Files.writeString(path, clean);
            restrictPermissions(path);
            log.info("[GMAIL] refresh token stored securely at {} (never logged/returned)", path);
        } catch (IOException ex) {
            log.error("[GMAIL] failed to persist refresh token to {}: {}", path, ex.getMessage());
            throw new IllegalStateException(
                    "Could not persist the access token server-side. Check GMAIL_TOKEN_FILE permissions.", ex);
        }
    }

    private String readTokenFile() {
        Path path = Path.of(props.getTokenFile());
        if (!Files.exists(path)) {
            return null;
        }
        try {
            String value = Files.readString(path).trim();
            return value.isEmpty() ? null : value;
        } catch (IOException ex) {
            log.warn("[GMAIL] could not read token file {}: {}", path, ex.getMessage());
            return null;
        }
    }

    private void restrictPermissions(Path path) {
        try {
            Files.setPosixFilePermissions(path, new LinkedHashSet<>(java.util.Arrays.asList(
                    PosixFilePermission.OWNER_READ, PosixFilePermission.OWNER_WRITE)));
        } catch (UnsupportedOperationException | IOException ex) {
            log.debug("[GMAIL] cannot apply POSIX 600 permissions on {} (unsupported here)", path);
        }
    }

    private boolean isNotBlank(String value) {
        return value != null && !value.isBlank();
    }
}