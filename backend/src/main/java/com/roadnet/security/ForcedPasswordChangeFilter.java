package com.roadnet.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.roadnet.exception.ErrorCodes;
import com.roadnet.model.User;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;

/**
 * Server-side enforcement of the forced password change.
 *
 * <p>The React guard in {@code ProtectedRoute} already redirects these accounts to
 * the change screen, but a client-side redirect is a suggestion, not a control:
 * any authenticated API call could simply omit it. This filter makes the
 * temporary-password obligation binding on the server, so the emailed plaintext
 * password cannot be used as a standing credential for real work.
 *
 * <p>Runs after {@link JwtAuthenticationFilter} so the principal is already
 * resolved and no second token parse is needed.
 */
@Component
public class ForcedPasswordChangeFilter extends OncePerRequestFilter {

    /**
     * The only endpoints a forced-change session may reach. Everything else is
     * refused until the password is replaced.
     *
     * <ul>
     *   <li>{@code /auth/change-password} — discharges the obligation.</li>
     *   <li>{@code /auth/logout} — a user must always be able to leave.</li>
     *   <li>{@code /me} — the client needs the profile (and the flag) to render
     *       the change screen; blocking it would deadlock the flow, since
     *       {@code AuthContext} treats a 403 on {@code /me} as a dead session.</li>
     * </ul>
     */
    private static final Set<String> ALLOWED_METHODS_FOR_ME = Set.of("GET");

    private final ObjectMapper objectMapper;

    public ForcedPasswordChangeFilter(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        User user = CurrentUser.get();

        if (user == null || !user.isMustChangePassword() || isAllowed(request)) {
            filterChain.doFilter(request, response);
            return;
        }

        writeRefusal(response);
    }

    private boolean isAllowed(HttpServletRequest request) {
        String path = request.getRequestURI();
        if (path == null) {
            return false;
        }
        // Strip a trailing slash so /api/me/ behaves like /api/me.
        if (path.length() > 1 && path.endsWith("/")) {
            path = path.substring(0, path.length() - 1);
        }
        if (path.equals("/api/auth/change-password") || path.equals("/api/auth/logout")) {
            return true;
        }
        // Only the bare /me read, matched exactly. Sub-resources such as
        // /api/me/access and /api/me/profile must not slip through on a
        // prefix match, so nothing that mutates is reachable here.
        return path.equals("/api/me") && ALLOWED_METHODS_FOR_ME.contains(request.getMethod());
    }

    private void writeRefusal(HttpServletResponse response) throws IOException {
        response.setStatus(HttpStatus.FORBIDDEN.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("timestamp", Instant.now().toString());
        body.put("status", HttpStatus.FORBIDDEN.value());
        body.put("error", "Forbidden");
        body.put("code", ErrorCodes.PASSWORD_CHANGE_REQUIRED);
        body.put("message", "You must set your own password before using ROAD.rw.");
        body.put("path", "/api/auth/change-password");

        response.getWriter().write(objectMapper.writeValueAsString(body));
    }

    /**
     * Never block the error dispatch itself, or the JSON body above would be
     * re-processed by this filter on the way out and rewritten as a 500.
     */
    @Override
    protected boolean shouldNotFilterErrorDispatch() {
        return true;
    }
}