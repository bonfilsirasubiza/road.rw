package com.roadnet.controller;

import com.roadnet.service.LandingPublicService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * The two write endpoints the public marketing site needs. Both are
 * unauthenticated, so the service sanitises every field and rate-limits per IP.
 */
@RestController
@RequestMapping("/api/public")
public class LandingPublicController {

    private final LandingPublicService landingPublicService;

    public LandingPublicController(LandingPublicService landingPublicService) {
        this.landingPublicService = landingPublicService;
    }

    @PostMapping("/support-messages")
    public Map<String, Object> supportMessage(@RequestBody Map<String, Object> body,
                                              HttpServletRequest request) {
        return landingPublicService.submitSupportMessage(body, clientIp(request));
    }

    @PostMapping("/chatbot/answer")
    public Map<String, Object> chatbotAnswer(@RequestBody Map<String, Object> body,
                                             HttpServletRequest request) {
        return landingPublicService.answer(body, clientIp(request));
    }

    private String clientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
