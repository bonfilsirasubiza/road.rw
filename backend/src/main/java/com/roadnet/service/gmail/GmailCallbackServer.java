package com.roadnet.service.gmail;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

/**
 * Minimal embedded loopback-only OAuth 2.0 redirect listener used to capture
 * the loopback redirect used by the Gmail OAuth 2.0 authorization flow.
 *
 * <p>After {@link #start(int, String)} it binds to 127.0.0.1 only (never exposed
 * on the network) and waits for Google's redirect to
 * {@code http://localhost:{port}/{path}?code=...&state=...}. A random CSRF
 * {@code state} is minted per flow and MUST match or the code is discarded.
 * The authorization code is captured once and consumed by
 * {@link #awaitCode(long)}; it is never logged and never exposed through the API.
 */
@Service
public class GmailCallbackServer {

    private static final Logger log = LoggerFactory.getLogger(GmailCallbackServer.class);

    private final SecureRandom random = new SecureRandom();

    private volatile HttpServer server;
    private volatile String expectedState;
    private volatile CompletableFuture<String> pending;

    /**
     * Binds the loopback listener and produces the CSRF state for the consent URL.
     *
     * @param port        loopback TCP port (must equal the port registered in Google Cloud)
     * @param contextPath redirect path on the loopback server (default {@code /callback})
     * @return the CSRF state to append to the authorization URL
     * @throws IOException if the port cannot be bound (e.g. already in use)
     */
    public synchronized String start(int port, String contextPath) throws IOException {
        if (port <= 0 || port > 65535) {
            throw new IllegalArgumentException("Gmail OAuth callback port must be between 1 and 65535");
        }
        stop();
        String path = (contextPath == null || contextPath.isBlank()) ? "/callback" : contextPath;
        if (!path.startsWith("/")) {
            path = "/" + path;
        }
        expectedState = newState();
        CompletableFuture<String> future = new CompletableFuture<>();
        HttpServer listener = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), port), 0);
        listener.createContext(path, this::handle);
        listener.setExecutor(null);
        listener.start();
        this.server = listener;
        this.pending = future;
        log.info("[GMAIL] OAuth callback listener started on http://localhost:{}{}", port, path);
        return expectedState;
    }

    /** True when a consent flow is open and the browser has not redirected yet. */
    public boolean isPending() {
        CompletableFuture<String> future = pending;
        return future != null && !future.isDone();
    }

    /**
     * Blocks up to {@code waitMillis} for the captured authorization code.
     *
     * @return the code, or {@code null} on timeout / error / no pending flow
     */
    public String awaitCode(long waitMillis) {
        CompletableFuture<String> future = pending;
        if (future == null) {
            return null;
        }
        try {
            return future.get(waitMillis, TimeUnit.MILLISECONDS);
        } catch (TimeoutException ex) {
            log.warn("[GMAIL] timed out waiting for the OAuth browser redirect");
            return null;
        } catch (Exception ex) {
            log.warn("[GMAIL] OAuth callback wait failed: {}", safe(ex.getMessage()));
            return null;
        }
    }

    /** Stops the listener and clears all pending flow state. */
    public synchronized void stop() {
        HttpServer listener = server;
        server = null;
        expectedState = null;
        pending = null;
        if (listener != null) {
            listener.stop(0);
        }
    }

    // ------------------------------------------------------------------ handler

    private void handle(HttpExchange exchange) {
        int status = 400;
        String body = "";
        try {
            URI uri = exchange.getRequestURI();
            Map<String, String> query = parseQuery(uri.getRawQuery());
            if (query.containsKey("error")) {
                body = "Authorization was not granted. You can close this page.";
                fail(query.get("error_description") != null ? query.get("error_description") : "access_denied");
            } else {
                String code = query.get("code");
                String state = query.get("state");
                if (code == null || code.isBlank()) {
                    body = "Missing authorization code. You can close this page.";
                    fail("missing code");
                } else if (expectedState == null || !expectedState.equals(state)) {
                    log.warn("[GMAIL] OAuth callback rejected: CSRF state mismatch (another process may be probing the port)");
                    body = "State validation failed. You can close this page.";
                    fail("state mismatch");
                } else {
                    status = 200;
                    body = "Authorization received. You can close this page.";
                    CompletableFuture<String> future = pending;
                    if (future != null) {
                        future.complete(code);
                    }
                }
            }
        } catch (Exception ex) {
            log.warn("[GMAIL] error handling OAuth callback: {}", safe(ex.getMessage()));
            body = "Internal error while completing authorization. You can close this page.";
        }
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "text/plain; charset=utf-8");
        exchange.getResponseHeaders().set("Cache-Control", "no-store");
        try {
            exchange.sendResponseHeaders(status, bytes.length);
            try (OutputStream out = exchange.getResponseBody()) {
                out.write(bytes);
            }
        } catch (IOException ex) {
            log.debug("[GMAIL] could not write OAuth callback response (browser may have closed): {}", safe(ex.getMessage()));
        } finally {
            exchange.close();
        }
    }

    private void fail(String reason) {
        CompletableFuture<String> future = pending;
        if (future != null && !future.isDone()) {
            future.completeExceptionally(new IllegalStateException(reason));
        }
    }

    private Map<String, String> parseQuery(String rawQuery) {
        Map<String, String> params = new HashMap<>();
        if (rawQuery == null || rawQuery.isBlank()) {
            return params;
        }
        for (String pair : rawQuery.split("&")) {
            int eq = pair.indexOf('=');
            if (eq <= 0) {
                continue;
            }
            params.put(pair.substring(0, eq), decode(pair.substring(eq + 1)));
        }
        return params;
    }

    private String decode(String value) {
        return java.net.URLDecoder.decode(value, StandardCharsets.UTF_8);
    }

    private String newState() {
        byte[] bytes = new byte[16];
        random.nextBytes(bytes);
        StringBuilder hex = new StringBuilder(32);
        for (byte b : bytes) {
            hex.append(String.format("%02x", b));
        }
        return hex.toString();
    }

    private String safe(String raw) {
        if (raw == null) {
            return "unknown error";
        }
        return raw.replaceAll("[\\r\\n\\t]", " ").trim();
    }
}