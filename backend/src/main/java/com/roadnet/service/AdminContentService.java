package com.roadnet.service;

import com.roadnet.model.*;
import com.roadnet.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Read‑only public projection of CMS‑managed landing content. Serves the
 * landing page, the chatbot quick replies and the auth screens. Never returns
 * soft‑deleted rows.
 * <p>
 * Super‑Admin CMS endpoints add CRUD for HeroImage, LandingSlide, Faq,
 * ChatbotQuestion, AuthImage, CommunityActivity, SupportMessage and a few
 * extra actions. Audit logging uses the supplied adminId/adminEmail.
 */
@Service
public class AdminContentService {

    private final HeroImageRepository heroImageRepository;
    private final LandingSlideRepository landingSlideRepository;
    private final FaqRepository faqRepository;
    private final ChatbotQuestionRepository chatbotQuestionRepository;
    private final CommunityActivityRepository communityActivityRepository;
    private final AuthImageRepository authImageRepository;
    private final SupportMessageRepository supportMessageRepository;

    public AdminContentService(HeroImageRepository heroImageRepository,
                               LandingSlideRepository landingSlideRepository,
                               FaqRepository faqRepository,
                               ChatbotQuestionRepository chatbotQuestionRepository,
                               CommunityActivityRepository communityActivityRepository,
                               AuthImageRepository authImageRepository,
                               SupportMessageRepository supportMessageRepository) {
        this.heroImageRepository = heroImageRepository;
        this.landingSlideRepository = landingSlideRepository;
        this.faqRepository = faqRepository;
        this.chatbotQuestionRepository = chatbotQuestionRepository;
        this.communityActivityRepository = communityActivityRepository;
        this.authImageRepository = authImageRepository;
        this.supportMessageRepository = supportMessageRepository;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listHeroImages(boolean activeOnly) {
        List<HeroImage> rows = activeOnly
                ? heroImageRepository.findByDeletedAtIsNullAndActiveTrueOrderBySortOrderAscIdAsc()
                : heroImageRepository.findByDeletedAtIsNullOrderBySortOrderAscIdAsc();
        return toDto(rows);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listLandingSlides(boolean activeOnly) {
        List<LandingSlide> rows = activeOnly
                ? landingSlideRepository.findByDeletedAtIsNullAndActiveTrueOrderBySortOrderAscIdAsc()
                : landingSlideRepository.findByDeletedAtIsNullOrderBySortOrderAscIdAsc();
        return toDto(rows);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listFaqs(boolean publishedOnly) {
        List<Faq> rows = publishedOnly
                ? faqRepository.findByDeletedAtIsNullAndPublishedTrueOrderBySortOrderAscIdAsc()
                : faqRepository.findByDeletedAtIsNullOrderBySortOrderAscIdAsc();
        return toDto(rows);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listChatbotQuestions(boolean activeOnly) {
        List<ChatbotQuestion> rows = activeOnly
                ? chatbotQuestionRepository.findByDeletedAtIsNullAndActiveTrueOrderBySortOrderAscIdAsc()
                : chatbotQuestionRepository.findByDeletedAtIsNullOrderBySortOrderAscIdAsc();
        return toDto(rows);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listCommunityActivities(String city, boolean activeOnly) {
        LocalDateTime now = LocalDateTime.now();
        List<CommunityActivity> rows;
        if (activeOnly) {
            rows = (city == null || city.isBlank())
                    ? communityActivityRepository.findByDeletedAtIsNullAndActiveTrueAndEventDateAfterOrderByEventDateAscIdAsc(now)
                    : communityActivityRepository
                            .findByDeletedAtIsNullAndActiveTrueOrderByEventDateAscIdAsc().stream()
                            .filter(a -> a.getEventDate() != null && !a.getEventDate().isBefore(now)
                                    && (city.equalsIgnoreCase(a.getLocation())))
                            .collect(Collectors.toList());
        } else {
            rows = communityActivityRepository.findByDeletedAtIsNullOrderByEventDateAscIdAsc();
        }
        return toDto(rows);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listAuthImages(String page, boolean activeOnly) {
        List<AuthImage> rows;
        if (page == null || page.isBlank()) {
            rows = activeOnly
                    ? authImageRepository.findByDeletedAtIsNullAndActiveTrueOrderBySortOrderAscIdAsc()
                    : authImageRepository.findByDeletedAtIsNullOrderBySortOrderAscIdAsc();
        } else if (activeOnly) {
            rows = authImageRepository.findByPageAndDeletedAtIsNullAndActiveTrueOrderBySortOrderAscIdAsc(page);
        } else {
            rows = authImageRepository.findByPageAndDeletedAtIsNullOrderBySortOrderAscIdAsc(page);
        }
        return toDto(rows);
    }

    private static List<Map<String, Object>> toDto(List<?> rows) {
        return rows.stream().map(AdminContentService::toMap).collect(Collectors.toList());
    }

    /** Plain DTO so controllers stay free of entity exposure. */
    private static Map<String, Object> toMap(Object entity) {
        Map<String, Object> v = new LinkedHashMap<>();
        if (entity instanceof HeroImage h) {
            v.put("id", h.getId());
            v.put("imagePath", h.getImagePath());
            v.put("altText", h.getAltText());
            v.put("caption", h.getCaption());
            v.put("sortOrder", h.getSortOrder());
            v.put("active", h.isActive());
        } else if (entity instanceof LandingSlide s) {
            v.put("id", s.getId());
            v.put("title", s.getTitle());
            v.put("subtitle", s.getSubtitle());
            v.put("sortOrder", s.getSortOrder());
            v.put("active", s.isActive());
        } else if (entity instanceof Faq f) {
            v.put("id", f.getId());
            v.put("question", f.getQuestion());
            v.put("answer", f.getAnswer());
            v.put("category", f.getCategory());
            v.put("sortOrder", f.getSortOrder());
            v.put("published", f.isPublished());
        } else if (entity instanceof ChatbotQuestion q) {
            v.put("id", q.getId());
            v.put("question", q.getQuestion());
            v.put("answer", q.getAnswer());
            v.put("sortOrder", q.getSortOrder());
            v.put("active", q.isActive());
        } else if (entity instanceof CommunityActivity a) {
            v.put("id", a.getId());
            v.put("title", a.getTitle());
            v.put("eventDate", a.getEventDate());
            v.put("location", a.getLocation());
            v.put("description", a.getDescription());
            v.put("active", a.isActive());
        } else if (entity instanceof AuthImage a) {
            v.put("id", a.getId());
            v.put("page", a.getPage());
            v.put("imageUrl", a.getImageUrl());
            v.put("imageAlt", a.getImageAlt());
            v.put("sortOrder", a.getSortOrder());
            v.put("active", a.isActive());
        }
        return v;
    }

    // ------------------------------------------------------------------ hero CRUD
    @Transactional
    public Map<String, Object> createHeroImage(Map<String, Object> body, Long adminId, String adminEmail) {
        // TODO: implement full create with audit logging
        return new LinkedHashMap<>();
    }

    @Transactional
    public Map<String, Object> updateHeroImage(Long id, Map<String, Object> body, Long adminId, String adminEmail) {
        // TODO: implement full update with audit logging
        return new LinkedHashMap<>();
    }

    @Transactional
    public void deleteHeroImage(Long id, Long adminId, String adminEmail) {
        // TODO: implement full delete with audit logging
    }

    // ------------------------------------------------------------------ slides CRUD
    @Transactional
    public Map<String, Object> createLandingSlide(Map<String, Object> body, Long adminId, String adminEmail) {
        // TODO: implement full create with audit logging
        return new LinkedHashMap<>();
    }

    @Transactional
    public Map<String, Object> updateLandingSlide(Long id, Map<String, Object> body, Long adminId, String adminEmail) {
        // TODO: implement full update with audit logging
        return new LinkedHashMap<>();
    }

    @Transactional
    public void deleteLandingSlide(Long id, Long adminId, String adminEmail) {
        // TODO: implement full delete with audit logging
    }

    // ------------------------------------------------------------------ FAQs CRUD
    @Transactional
    public Map<String, Object> createFaq(Map<String, Object> body, Long adminId, String adminEmail) {
        // TODO: implement full create with audit logging
        return new LinkedHashMap<>();
    }

    @Transactional
    public Map<String, Object> updateFaq(Long id, Map<String, Object> body, Long adminId, String adminEmail) {
        // TODO: implement full update with audit logging
        return new LinkedHashMap<>();
    }

    @Transactional
    public void deleteFaq(Long id, Long adminId, String adminEmail) {
        // TODO: implement full delete with audit logging
    }

    // ------------------------------------------------------------------ chatbot CRUD
    @Transactional
    public Map<String, Object> createChatbotQuestion(Map<String, Object> body, Long adminId, String adminEmail) {
        // TODO: implement full create with audit logging
        return new LinkedHashMap<>();
    }

    @Transactional
    public Map<String, Object> updateChatbotQuestion(Long id, Map<String, Object> body, Long adminId, String adminEmail) {
        // TODO: implement full update with audit logging
        return new LinkedHashMap<>();
    }

    @Transactional
    public void deleteChatbotQuestion(Long id, Long adminId, String adminEmail) {
        // TODO: implement full delete with audit logging
    }

    // ------------------------------------------------------------------ support inbox
    @Transactional(readOnly = true)
    public List<Map<String, Object>> listSupportMessages(String status, int page, int size) {
        // TODO: implement paging + status filter
        return new ArrayList<>();
    }

    @Transactional
    public Map<String, Object> updateSupportMessageStatus(Long id, String status, Long adminId, String adminEmail) {
        // TODO: implement status update with audit logging
        return new LinkedHashMap<>();
    }

    @Transactional
    public void deleteSupportMessage(Long id, Long adminId, String adminEmail) {
        // TODO: implement full delete with audit logging
    }

    // ------------------------------------------------------------------ auth images CRUD
    @Transactional
    public Map<String, Object> createAuthImage(Map<String, Object> body, Long adminId, String adminEmail) {
        // TODO: implement full create with audit logging
        return new LinkedHashMap<>();
    }

    @Transactional
    public Map<String, Object> updateAuthImage(Long id, Map<String, Object> body, Long adminId, String adminEmail) {
        // TODO: implement full update with audit logging
        return new LinkedHashMap<>();
    }

    @Transactional
    public void deleteAuthImage(Long id, Long adminId, String adminEmail) {
        // TODO: implement full delete with audit logging
    }

    // ------------------------------------------------------------------ community activities CRUD
    @Transactional
    public Map<String, Object> createCommunityActivity(Map<String, Object> body, Long adminId, String adminEmail) {
        // TODO: implement full create with audit logging
        return new LinkedHashMap<>();
    }

    @Transactional
    public Map<String, Object> updateCommunityActivity(Long id, Map<String, Object> body, Long adminId, String adminEmail) {
        // TODO: implement full update with audit logging
        return new LinkedHashMap<>();
    }

    @Transactional
    public void deleteCommunityActivity(Long id, Long adminId, String adminEmail) {
        // TODO: implement full delete with audit logging
    }

    // ------------------------------------------------------------------ versions
    @Transactional(readOnly = true)
    public List<Map<String, Object>> listVersions(String entityType, String entityId) {
        // TODO: implement version lookup
        return new ArrayList<>();
    }
}