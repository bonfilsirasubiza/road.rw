package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.ChatbotQuestion;
import com.roadnet.model.Faq;
import com.roadnet.model.SupportMessage;
import com.roadnet.repository.ChatbotQuestionRepository;
import com.roadnet.repository.FaqRepository;
import com.roadnet.repository.SupportMessageRepository;
import com.roadnet.service.trust.RateLimiterService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class LandingPublicServiceTest {

    @Mock private SupportMessageRepository supportMessageRepository;
    @Mock private ChatbotQuestionRepository chatbotQuestionRepository;
    @Mock private FaqRepository faqRepository;
    @Mock private SiteSettingsService settingsService;
    @Mock private RateLimiterService rateLimiter;

    private LandingPublicService service;

    @BeforeEach
    void setUp() {
        service = new LandingPublicService(supportMessageRepository, chatbotQuestionRepository,
                faqRepository, settingsService, rateLimiter);
    }

    @Test
    void submitSupportMessageSavesSanitizedRecord() {
        when(rateLimiter.tryConsume("1.2.3.4", "landing-support-message")).thenReturn(true);
        when(supportMessageRepository.save(any(SupportMessage.class))).thenAnswer(inv -> {
            SupportMessage row = inv.getArgument(0);
            row.setId(42L);
            return row;
        });

        Map<String, Object> res = service.submitSupportMessage(Map.of(
                "name", "<b>Jane Doe</b>",
                "email", "jane@example.com",
                "message", "Hello <script>alert(1)</script> world!"
        ), "1.2.3.4");

        assertThat(res.get("received")).isEqualTo(true);
        assertThat(res.get("id")).isEqualTo(42L);

        ArgumentCaptor<SupportMessage> captor = ArgumentCaptor.forClass(SupportMessage.class);
        verify(supportMessageRepository).save(captor.capture());
        SupportMessage saved = captor.getValue();
        assertThat(saved.getName()).isEqualTo("Jane Doe");
        assertThat(saved.getEmail()).isEqualTo("jane@example.com");
        assertThat(saved.getMessage()).isEqualTo("Hello alert(1) world!");
        assertThat(saved.getStatus()).isEqualTo("new");
        assertThat(saved.getIpAddress()).isEqualTo("1.2.3.4");
    }

    @Test
    void submitSupportMessageValidatesRequiredFields() {
        when(rateLimiter.tryConsume(any(), eq("landing-support-message"))).thenReturn(true);

        assertThatThrownBy(() -> service.submitSupportMessage(Map.of("name", "", "message", "Hi"), "1.2.3.4"))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("Please tell us your name");

        assertThatThrownBy(() -> service.submitSupportMessage(Map.of("name", "Jane", "message", ""), "1.2.3.4"))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("Please write a message");

        assertThatThrownBy(() -> service.submitSupportMessage(Map.of(
                "name", "Jane", "email", "invalid-email", "message", "Hi"), "1.2.3.4"))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("valid email address");

        verify(supportMessageRepository, never()).save(any());
    }

    @Test
    void submitSupportMessageEnforcesRateLimit() {
        when(rateLimiter.tryConsume("1.2.3.4", "landing-support-message")).thenReturn(false);

        assertThatThrownBy(() -> service.submitSupportMessage(Map.of(
                "name", "Jane", "message", "Hi"), "1.2.3.4"))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> assertThat(((ApiException) ex).getStatus().value()).isEqualTo(429));
    }

    @Test
    void chatbotAnswersMatchingQuestion() {
        when(rateLimiter.tryConsume("1.2.3.4", "landing-chatbot-answer")).thenReturn(true);
        when(settingsService.getPublicValues()).thenReturn(Map.of("support_email", "support@roadnet.app"));

        ChatbotQuestion q = new ChatbotQuestion();
        q.setQuestion("How do I become a provider?");
        q.setAnswer("Apply through the partner application form.");
        when(chatbotQuestionRepository.findByDeletedAtIsNullAndActiveTrueOrderBySortOrderAscIdAsc())
                .thenReturn(List.of(q));
        when(faqRepository.findByDeletedAtIsNullAndPublishedTrueOrderBySortOrderAscIdAsc())
                .thenReturn(List.of());

        Map<String, Object> res = service.answer(Map.of("question", "how can I become provider"), "1.2.3.4");

        assertThat(res.get("matched")).isEqualTo(true);
        assertThat(res.get("answer")).isEqualTo("Apply through the partner application form.");
    }

    @Test
    void chatbotFallsBackWithSupportContactWhenNoMatch() {
        when(rateLimiter.tryConsume("1.2.3.4", "landing-chatbot-answer")).thenReturn(true);
        when(settingsService.getPublicValues()).thenReturn(Map.of(
                "support_email", "help@roadnet.rw",
                "support_phone", "+250 788 000 000"
        ));
        when(chatbotQuestionRepository.findByDeletedAtIsNullAndActiveTrueOrderBySortOrderAscIdAsc())
                .thenReturn(List.of());
        when(faqRepository.findByDeletedAtIsNullAndPublishedTrueOrderBySortOrderAscIdAsc())
                .thenReturn(List.of());

        Map<String, Object> res = service.answer(Map.of("question", "What is quantum gravity?"), "1.2.3.4");

        assertThat(res.get("matched")).isEqualTo(false);
        assertThat((String) res.get("answer")).contains("help@roadnet.rw").contains("+250 788 000 000");
    }

    @Test
    void chatbotEnforcesRateLimit() {
        when(rateLimiter.tryConsume("1.2.3.4", "landing-chatbot-answer")).thenReturn(false);

        assertThatThrownBy(() -> service.answer(Map.of("question", "Hello"), "1.2.3.4"))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> assertThat(((ApiException) ex).getStatus().value()).isEqualTo(429));
    }
}
