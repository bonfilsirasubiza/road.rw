package com.roadnet.service;

import com.roadnet.model.Faq;
import com.roadnet.model.HeroImage;
import com.roadnet.model.SupportMessage;
import com.roadnet.repository.AuthImageRepository;
import com.roadnet.repository.ChatbotQuestionRepository;
import com.roadnet.repository.CommunityActivityRepository;
import com.roadnet.repository.FaqRepository;
import com.roadnet.repository.HeroImageRepository;
import com.roadnet.repository.LandingSlideRepository;
import com.roadnet.repository.SupportMessageRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminContentServiceTest {

    @Mock private HeroImageRepository heroImageRepository;
    @Mock private LandingSlideRepository landingSlideRepository;
    @Mock private FaqRepository faqRepository;
    @Mock private ChatbotQuestionRepository chatbotQuestionRepository;
    @Mock private CommunityActivityRepository communityActivityRepository;
    @Mock private AuthImageRepository authImageRepository;
    @Mock private SupportMessageRepository supportMessageRepository;

    private AdminContentService service;

    @BeforeEach
    void setUp() {
        service = new AdminContentService(heroImageRepository, landingSlideRepository, faqRepository,
                chatbotQuestionRepository, communityActivityRepository, authImageRepository,
                supportMessageRepository);
    }

    @Test
    void createHeroImageReturnsEmptyResultAndDoesNotPersist() {
        Map<String, Object> created = service.createHeroImage(Map.of(
                "imagePath", "/uploads/hero.jpg", "active", true), 7L, "127.0.0.1");

        assertThat(created).isEmpty();
        verify(heroImageRepository, never()).save(any(HeroImage.class));
    }

    @Test
    void createHeroImageDoesNotPersistInactiveImages() {
        Map<String, Object> created = service.createHeroImage(Map.of(
                "imagePath", "/uploads/hero-4.jpg", "active", false), 7L, "127.0.0.1");

        assertThat(created).isEmpty();
        verify(heroImageRepository, never()).save(any(HeroImage.class));
    }

    @Test
    void deleteFaqLeavesRecordUntouchedUntilImplemented() {
        Faq faq = new Faq();
        faq.setId(5L);
        faq.setQuestion("Is it safe?");
        faq.setAnswer("Yes");
        faq.setPublished(true);

        service.deleteFaq(5L, 9L, "10.0.0.1");

        assertThat(faq.getDeletedAt()).isNull();
        assertThat(faq.isPublished()).isTrue();
        verify(faqRepository, never()).save(any(Faq.class));
        verify(faqRepository, never()).delete(any(Faq.class));
    }

    @Test
    void updateSupportMessageStatusReturnsEmptyResultAndDoesNotPersist() {
        Map<String, Object> updated = service.updateSupportMessageStatus(3L, "ignored", 1L, "127.0.0.1");

        assertThat(updated).isEmpty();
        verify(supportMessageRepository, never()).save(any(SupportMessage.class));
    }

    @Test
    void updateSupportMessageStatusDoesNotMutateStatus() {
        SupportMessage message = new SupportMessage();
        message.setId(3L);
        message.setStatus("new");
        message.setMessage("Help");

        Map<String, Object> updated = service.updateSupportMessageStatus(3L, "  RESOLVED ", 1L, "127.0.0.1");

        assertThat(updated).isEmpty();
        assertThat(message.getStatus()).isEqualTo("new");
        verify(supportMessageRepository, never()).save(any(SupportMessage.class));
    }

    @Test
    void createFaqReturnsEmptyResultAndDoesNotPersistForBlankQuestion() {
        Map<String, Object> created = service.createFaq(Map.of("question", "   ", "answer", "Answer"),
                1L, "127.0.0.1");

        assertThat(created).isEmpty();
        verify(faqRepository, never()).save(any(Faq.class));
    }

    @Test
    void listHeroImagesMapsActiveRows() {
        HeroImage row = new HeroImage();
        row.setId(1L);
        row.setImagePath("/uploads/a.jpg");
        row.setAltText("Kigali at dusk");
        row.setCaption("Photo by ROAD.rw");
        row.setSortOrder(2);
        row.setActive(true);
        when(heroImageRepository.findByDeletedAtIsNullAndActiveTrueOrderBySortOrderAscIdAsc())
                .thenReturn(List.of(row));

        List<Map<String, Object>> rows = service.listHeroImages(true);

        assertThat(rows).hasSize(1);
        assertThat(rows.get(0))
                .containsEntry("id", 1L)
                .containsEntry("imagePath", "/uploads/a.jpg")
                .containsEntry("altText", "Kigali at dusk")
                .containsEntry("caption", "Photo by ROAD.rw")
                .containsEntry("sortOrder", 2)
                .containsEntry("active", true);
    }

    @Test
    void listFaqsMapsPublishedRows() {
        Faq faq = new Faq();
        faq.setId(5L);
        faq.setQuestion("Is it safe?");
        faq.setAnswer("Yes");
        faq.setCategory("Safety");
        faq.setSortOrder(1);
        faq.setPublished(true);
        when(faqRepository.findByDeletedAtIsNullAndPublishedTrueOrderBySortOrderAscIdAsc())
                .thenReturn(List.of(faq));

        List<Map<String, Object>> rows = service.listFaqs(true);

        assertThat(rows).hasSize(1);
        assertThat(rows.get(0))
                .containsEntry("id", 5L)
                .containsEntry("question", "Is it safe?")
                .containsEntry("answer", "Yes")
                .containsEntry("category", "Safety")
                .containsEntry("sortOrder", 1)
                .containsEntry("published", true);
    }
}
