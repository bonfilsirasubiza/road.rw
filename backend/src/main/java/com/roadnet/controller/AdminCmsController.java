package com.roadnet.controller;

import com.roadnet.security.CurrentUser;
import com.roadnet.service.AdminContentService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/**
 * SuperAdmin CMS endpoints. Access is restricted centrally here so no handler
 * can be added later without the role check.
 */
@RestController
@RequestMapping("/api/admin/cms")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class AdminCmsController {

    private final AdminContentService service;

    public AdminCmsController(AdminContentService service) {
        this.service = service;
    }

    // ------------------------------------------------------------------ hero

    @GetMapping("/hero-images")
    public List<Map<String, Object>> heroImages(@RequestParam(defaultValue = "false") boolean activeOnly) {
        return service.listHeroImages(activeOnly);
    }

    @PostMapping("/hero-images")
    public ResponseEntity<Map<String, Object>> createHero(@RequestBody Map<String, Object> body,
                                                          HttpServletRequest http) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.createHeroImage(body, adminId(), ip(http)));
    }

    @PutMapping("/hero-images/{id}")
    public Map<String, Object> updateHero(@PathVariable Long id, @RequestBody Map<String, Object> body,
                                          HttpServletRequest http) {
        return service.updateHeroImage(id, body, adminId(), ip(http));
    }

    @DeleteMapping("/hero-images/{id}")
    public ResponseEntity<Void> deleteHero(@PathVariable Long id, HttpServletRequest http) {
        service.deleteHeroImage(id, adminId(), ip(http));
        return ResponseEntity.noContent().build();
    }

    // ---------------------------------------------------------------- slides

    @GetMapping("/slides")
    public List<Map<String, Object>> slides(@RequestParam(defaultValue = "false") boolean activeOnly) {
        return service.listLandingSlides(activeOnly);
    }

    @PostMapping("/slides")
    public ResponseEntity<Map<String, Object>> createSlide(@RequestBody Map<String, Object> body,
                                                           HttpServletRequest http) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.createLandingSlide(body, adminId(), ip(http)));
    }

    @PutMapping("/slides/{id}")
    public Map<String, Object> updateSlide(@PathVariable Long id, @RequestBody Map<String, Object> body,
                                           HttpServletRequest http) {
        return service.updateLandingSlide(id, body, adminId(), ip(http));
    }

    @DeleteMapping("/slides/{id}")
    public ResponseEntity<Void> deleteSlide(@PathVariable Long id, HttpServletRequest http) {
        service.deleteLandingSlide(id, adminId(), ip(http));
        return ResponseEntity.noContent().build();
    }

    // ------------------------------------------------------------------ FAQs

    @GetMapping("/faqs")
    public List<Map<String, Object>> faqs(@RequestParam(defaultValue = "false") boolean publishedOnly) {
        return service.listFaqs(publishedOnly);
    }

    @PostMapping("/faqs")
    public ResponseEntity<Map<String, Object>> createFaq(@RequestBody Map<String, Object> body,
                                                         HttpServletRequest http) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.createFaq(body, adminId(), ip(http)));
    }

    @PutMapping("/faqs/{id}")
    public Map<String, Object> updateFaq(@PathVariable Long id, @RequestBody Map<String, Object> body,
                                         HttpServletRequest http) {
        return service.updateFaq(id, body, adminId(), ip(http));
    }

    @DeleteMapping("/faqs/{id}")
    public ResponseEntity<Void> deleteFaq(@PathVariable Long id, HttpServletRequest http) {
        service.deleteFaq(id, adminId(), ip(http));
        return ResponseEntity.noContent().build();
    }

    // --------------------------------------------------------------- chatbot

    @GetMapping("/chatbot-questions")
    public List<Map<String, Object>> chatbotQuestions(@RequestParam(defaultValue = "false") boolean activeOnly) {
        return service.listChatbotQuestions(activeOnly);
    }

    @PostMapping("/chatbot-questions")
    public ResponseEntity<Map<String, Object>> createChatbotQuestion(@RequestBody Map<String, Object> body,
                                                                     HttpServletRequest http) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.createChatbotQuestion(body, adminId(), ip(http)));
    }

    @PutMapping("/chatbot-questions/{id}")
    public Map<String, Object> updateChatbotQuestion(@PathVariable Long id, @RequestBody Map<String, Object> body,
                                                     HttpServletRequest http) {
        return service.updateChatbotQuestion(id, body, adminId(), ip(http));
    }

    @DeleteMapping("/chatbot-questions/{id}")
    public ResponseEntity<Void> deleteChatbotQuestion(@PathVariable Long id, HttpServletRequest http) {
        service.deleteChatbotQuestion(id, adminId(), ip(http));
        return ResponseEntity.noContent().build();
    }

    // -------------------------------------------------------- support inbox

    @GetMapping("/support-messages")
    public List<Map<String, Object>> supportMessages(@RequestParam(required = false) String status,
                                                     @RequestParam(defaultValue = "0") int page,
                                                     @RequestParam(defaultValue = "20") int size) {
        return service.listSupportMessages(status, page, size);
    }

    @PatchMapping("/support-messages/{id}/status")
    public Map<String, Object> updateSupportStatus(@PathVariable Long id,
                                                   @RequestBody Map<String, Object> body,
                                                   HttpServletRequest http) {
        Object status = body == null ? null : body.get("status");
        return service.updateSupportMessageStatus(id, status == null ? null : status.toString(), adminId(), ip(http));
    }

    @DeleteMapping("/support-messages/{id}")
    public ResponseEntity<Void> deleteSupportMessage(@PathVariable Long id, HttpServletRequest http) {
        service.deleteSupportMessage(id, adminId(), ip(http));
        return ResponseEntity.noContent().build();
    }

    // ------------------------------------------------------------ auth art

    @GetMapping("/auth-images")
    public List<Map<String, Object>> authImages(@RequestParam(required = false) String page,
                                                @RequestParam(defaultValue = "false") boolean activeOnly) {
        return service.listAuthImages(page, activeOnly);
    }

    @PostMapping("/auth-images")
    public ResponseEntity<Map<String, Object>> createAuthImage(@RequestBody Map<String, Object> body,
                                                               HttpServletRequest http) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.createAuthImage(body, adminId(), ip(http)));
    }

    @PutMapping("/auth-images/{id}")
    public Map<String, Object> updateAuthImage(@PathVariable Long id, @RequestBody Map<String, Object> body,
                                               HttpServletRequest http) {
        return service.updateAuthImage(id, body, adminId(), ip(http));
    }

    @DeleteMapping("/auth-images/{id}")
    public ResponseEntity<Void> deleteAuthImage(@PathVariable Long id, HttpServletRequest http) {
        service.deleteAuthImage(id, adminId(), ip(http));
        return ResponseEntity.noContent().build();
    }

    // ------------------------------------------------------------- activities

    @GetMapping("/activities")
    public List<Map<String, Object>> activities(@RequestParam(required = false) String city,
                                                @RequestParam(defaultValue = "false") boolean activeOnly) {
        return service.listCommunityActivities(city, activeOnly);
    }

    @PostMapping("/activities")
    public ResponseEntity<Map<String, Object>> createActivity(@RequestBody Map<String, Object> body,
                                                              HttpServletRequest http) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.createCommunityActivity(body, adminId(), ip(http)));
    }

    @PutMapping("/activities/{id}")
    public Map<String, Object> updateActivity(@PathVariable Long id, @RequestBody Map<String, Object> body,
                                              HttpServletRequest http) {
        return service.updateCommunityActivity(id, body, adminId(), ip(http));
    }

    @DeleteMapping("/activities/{id}")
    public ResponseEntity<Void> deleteActivity(@PathVariable Long id, HttpServletRequest http) {
        service.deleteCommunityActivity(id, adminId(), ip(http));
        return ResponseEntity.noContent().build();
    }

    // --------------------------------------------------------------- versions

    @GetMapping("/versions")
    public List<Map<String, Object>> versions(@RequestParam String entity, @RequestParam String entityId) {
        return service.listVersions(entity, entityId);
    }

    private Long adminId() {
        return CurrentUser.get() == null ? null : CurrentUser.get().getId();
    }

    private String ip(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
