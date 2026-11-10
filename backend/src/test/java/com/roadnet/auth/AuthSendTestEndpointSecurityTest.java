package com.roadnet.auth;

import com.roadnet.support.AbstractIntegrationTest;
import org.junit.jupiter.api.Test;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Guards the unauthenticated SMTP quick-test hook. {@code /api/auth/**} is
 * {@code permitAll}, so without a gate anyone on the internet could make the
 * server send an arbitrary email. The endpoint is opt-in
 * ({@code roadnet.auth.send-test-enabled}) and off by default; this test proves
 * the default deployment does not expose it. See docs/LOGIC-RISK-REGISTER.md #1.
 */
class AuthSendTestEndpointSecurityTest extends AbstractIntegrationTest {

    @Test
    void isNotReachableWhenDisabledByDefault() throws Exception {
        mockMvc.perform(get("/api/auth/send-test").param("email", "attacker@example.com"))
                .andExpect(status().isNotFound())
                .andExpect(content().string(""));
    }
}
