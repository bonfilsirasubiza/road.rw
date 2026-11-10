package com.roadnet.auth;

import com.roadnet.controller.AuthController;
import com.roadnet.service.MailService;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.mock;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * The other half of {@link AuthSendTestEndpointSecurityTest}: when a developer
 * explicitly opts in, the SMTP probe must still work. This is a controller-unit
 * test (no Spring context, no container) so it stays fast.
 */
class AuthSendTestEndpointEnabledTest {

    @Test
    void isReachableWhenExplicitlyEnabled() throws Exception {
        MailService mailService = mock(MailService.class);
        given(mailService.sendTestCode("dev@example.com")).willReturn("sent");

        AuthController controller = new AuthController(
                null, null, null, mailService, null, null, null);
        ReflectionTestUtils.setField(controller, "sendTestEnabled", true);

        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(controller).build();

        mockMvc.perform(get("/api/auth/send-test").param("email", "dev@example.com"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value("123456"))
                .andExpect(jsonPath("$.sent").value(true));
    }
}
