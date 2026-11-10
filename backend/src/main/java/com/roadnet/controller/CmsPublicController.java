package com.roadnet.controller;

import com.roadnet.service.AdminContentService;
import com.roadnet.service.SiteSettingsService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Read-only public projection of CMS-managed content, consumed by the landing
 * page, the chatbot and the auth screens. Never exposes soft-deleted rows.
 */
@RestController
@RequestMapping("/api/public/cms")
public class CmsPublicController {

    private final AdminContentService contentService;
    private final SiteSettingsService settingsService;

    public CmsPublicController(AdminContentService contentService, SiteSettingsService settingsService) {
        this.contentService = contentService;
        this.settingsService = settingsService;
    }

    @GetMapping
    public Map<String, Object> get() {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("heroImages", contentService.listHeroImages(true));
        out.put("slides", contentService.listLandingSlides(true));
        out.put("faqs", contentService.listFaqs(true));
        out.put("chatbotQuestions", contentService.listChatbotQuestions(true));
        out.put("activities", contentService.listCommunityActivities(null, true));
        out.put("authImages", contentService.listAuthImages(null, true));
        out.put("settings", settingsService.getPublicValues());
        return out;
    }

    @GetMapping("/hero-images")
    public List<Map<String, Object>> heroImages() {
        return contentService.listHeroImages(true);
    }

    @GetMapping("/faqs")
    public List<Map<String, Object>> faqs() {
        return contentService.listFaqs(true);
    }

    @GetMapping("/chatbot-questions")
    public List<Map<String, Object>> chatbotQuestions() {
        return contentService.listChatbotQuestions(true);
    }

    @GetMapping("/auth-images")
    public Map<String, List<Map<String, Object>>> authImages() {
        return Map.of(
                "login", contentService.listAuthImages("login", true),
                "register", contentService.listAuthImages("register", true));
    }
}
