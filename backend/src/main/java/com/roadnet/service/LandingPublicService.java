package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.ChatbotQuestion;
import com.roadnet.model.Faq;
import com.roadnet.model.SupportMessage;
import com.roadnet.repository.ChatbotQuestionRepository;
import com.roadnet.repository.FaqRepository;
import com.roadnet.repository.SupportMessageRepository;
import com.roadnet.service.trust.RateLimiterService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * Public, unauthenticated behaviour for the marketing site: the contact form
 * and the landing-page chatbot.
 *
 * <p>Both endpoints are reachable without a session, so every input is
 * sanitised (tags stripped, control characters removed, length capped) and
 * rate-limited per IP before it reaches storage or a reply. The chatbot never
 * calls an external model: it matches the visitor's question against the
 * SuperAdmin-managed prompts and published FAQs, then falls back to the real
 * support contact details rather than inventing an answer.
 */
@Service
public class LandingPublicService {

    private static final int MAX_NAME = 150;
    private static final int MAX_EMAIL = 150;
    private static final int MAX_MESSAGE = 5000;
    private static final int MAX_QUESTION = 500;
    private static final double MATCH_THRESHOLD = 0.5;

    private static final Set<String> STOP_WORDS = Set.of(
            "a", "am", "an", "and", "are", "as", "at", "be", "can", "could", "do", "does",
            "for", "from", "how", "i", "if", "in", "is", "it", "me", "my", "of", "on",
            "or", "please", "should", "that", "the", "this", "to", "us", "was", "we",
            "what", "when", "where", "which", "who", "why", "will", "with", "would", "you",
            "your");

    private static final String SUPPORT_ACTION = "landing-support-message";
    private static final String CHATBOT_ACTION = "landing-chatbot-answer";

    private final SupportMessageRepository supportMessageRepository;
    private final ChatbotQuestionRepository chatbotQuestionRepository;
    private final FaqRepository faqRepository;
    private final SiteSettingsService settingsService;
    private final RateLimiterService rateLimiter;

    public LandingPublicService(SupportMessageRepository supportMessageRepository,
                                ChatbotQuestionRepository chatbotQuestionRepository,
                                FaqRepository faqRepository,
                                SiteSettingsService settingsService,
                                RateLimiterService rateLimiter) {
        this.supportMessageRepository = supportMessageRepository;
        this.chatbotQuestionRepository = chatbotQuestionRepository;
        this.faqRepository = faqRepository;
        this.settingsService = settingsService;
        this.rateLimiter = rateLimiter;
    }

    /** Stores a message from the public contact form / chatbot. */
    @Transactional
    public Map<String, Object> submitSupportMessage(Map<String, Object> body, String ipAddress) {
        String ip = key(ipAddress);
        if (!rateLimiter.tryConsume(ip, SUPPORT_ACTION)) {
            throw new ApiException("Too many messages from this address. Please try again later.",
                    HttpStatus.TOO_MANY_REQUESTS, "RATE_LIMITED");
        }

        String name = sanitize(string(body, "name"), MAX_NAME);
        String email = sanitize(string(body, "email"), MAX_EMAIL);
        String message = sanitize(string(body, "message"), MAX_MESSAGE);

        if (name.isEmpty()) {
            throw new ApiException("Please tell us your name", HttpStatus.BAD_REQUEST);
        }
        if (message.isEmpty()) {
            throw new ApiException("Please write a message", HttpStatus.BAD_REQUEST);
        }
        if (!email.isEmpty() && !email.matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$")) {
            throw new ApiException("Please enter a valid email address", HttpStatus.BAD_REQUEST);
        }

        SupportMessage row = new SupportMessage();
        row.setName(name);
        row.setEmail(email.isEmpty() ? null : email);
        row.setMessage(message);
        row.setStatus("new");
        row.setIpAddress(truncate(ipAddress == null ? null : ipAddress.trim(), 64));
        supportMessageRepository.save(row);

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("received", true);
        out.put("id", row.getId());
        out.put("message", "Thank you — your message is with our team.");
        return out;
    }

    /**
     * Answers a visitor's question from the managed chatbot prompts, then the
     * published FAQs. Unknown questions get the genuine support contact and an
     * invitation to leave a message; the endpoint never fabricates an answer.
     */
    @Transactional(readOnly = true)
    public Map<String, Object> answer(Map<String, Object> body, String ipAddress) {
        String ip = key(ipAddress);
        if (!rateLimiter.tryConsume(ip, CHATBOT_ACTION)) {
            throw new ApiException("Too many questions from this address. Please try again in a minute.",
                    HttpStatus.TOO_MANY_REQUESTS, "RATE_LIMITED");
        }

        String question = sanitize(string(body, "question"), MAX_QUESTION);
        if (question.isEmpty()) {
            throw new ApiException("Please type a question", HttpStatus.BAD_REQUEST);
        }

        List<Candidate> candidates = new ArrayList<>();
        for (ChatbotQuestion row : chatbotQuestionRepository
                .findByDeletedAtIsNullAndActiveTrueOrderBySortOrderAscIdAsc()) {
            candidates.add(new Candidate(row.getQuestion(), row.getAnswer(), true));
        }
        for (Faq row : faqRepository
                .findByDeletedAtIsNullAndPublishedTrueOrderBySortOrderAscIdAsc()) {
            candidates.add(new Candidate(row.getQuestion(), row.getAnswer(), false));
        }

        Candidate best = null;
        double bestScore = 0;
        for (Candidate candidate : candidates) {
            double score = score(question, candidate.question);
            if (score > bestScore) {
                best = candidate;
                bestScore = score;
            }
        }

        Map<String, Object> out = new LinkedHashMap<>();
        List<String> quickReplies = quickReplies();
        out.put("quickReplies", quickReplies);
        out.put("contact", contact());

        if (best != null && bestScore >= MATCH_THRESHOLD
                && best.answer != null && !best.answer.isBlank()) {
            out.put("matched", true);
            out.put("matchedQuestion", best.question);
            out.put("answer", best.answer.trim());
            return out;
        }

        out.put("matched", false);
        out.put("answer", fallbackAnswer());
        return out;
    }

    /** The quick-reply chips, ordered exactly as the SuperAdmin arranged them. */
    @Transactional(readOnly = true)
    public List<String> quickReplies() {
        List<String> out = new ArrayList<>();
        for (ChatbotQuestion row : chatbotQuestionRepository
                .findByDeletedAtIsNullAndActiveTrueOrderBySortOrderAscIdAsc()) {
            if (row.getQuestion() != null && !row.getQuestion().isBlank()) {
                out.add(row.getQuestion().trim());
            }
        }
        return out;
    }

    private Map<String, Object> contact() {
        Map<String, Object> values = settingsService.getPublicValues();
        Map<String, Object> contact = new LinkedHashMap<>();
        contact.put("email", values.get("support_email"));
        contact.put("phone", values.get("support_phone"));
        contact.put("whatsapp", values.get("whatsapp"));
        contact.put("workingHours", values.get("working_hours"));
        return contact;
    }

    private String fallbackAnswer() {
        Map<String, Object> contact = contact();
        Object email = contact.get("email");
        Object phone = contact.get("phone");
        StringBuilder text = new StringBuilder(
                "I do not have a saved answer for that yet. Our team can help directly");
        if (email != null && !email.toString().isBlank()) {
            text.append(" at ").append(email);
        }
        if (phone != null && !phone.toString().isBlank()) {
            text.append(" or on ").append(phone);
        }
        text.append(". You can also leave a message below and we will reply.");
        return text.toString();
    }

    private double score(String query, String candidate) {
        if (candidate == null || candidate.isBlank()) {
            return 0;
        }
        String normalQuery = normalise(query);
        String normalCandidate = normalise(candidate);
        if (normalQuery.isEmpty() || normalCandidate.isEmpty()) {
            return 0;
        }
        if (normalCandidate.contains(normalQuery) || normalQuery.contains(normalCandidate)) {
            return 1.0;
        }

        Set<String> queryTokens = tokens(normalQuery);
        Set<String> candidateTokens = tokens(normalCandidate);
        if (queryTokens.isEmpty() || candidateTokens.isEmpty()) {
            return 0;
        }
        int overlap = 0;
        for (String token : queryTokens) {
            if (candidateTokens.contains(token)) {
                overlap++;
            }
        }
        return (double) overlap / queryTokens.size();
    }

    private static String normalise(String value) {
        return value.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9\\s]", " ").replaceAll("\\s+", " ").trim();
    }

    private static Set<String> tokens(String normalised) {
        Set<String> tokens = new LinkedHashSet<>();
        for (String token : Arrays.asList(normalised.split(" "))) {
            if (!token.isBlank() && token.length() > 1 && !STOP_WORDS.contains(token)) {
                tokens.add(token);
            }
        }
        return tokens;
    }

    private static String string(Map<String, Object> body, String key) {
        Object value = body == null ? null : body.get(key);
        return value == null ? "" : value.toString();
    }

    /** Plain text only: tags and control characters are removed, never escaped in place. */
    private static String sanitize(String value, int maxLength) {
        if (value == null) {
            return "";
        }
        String cleaned = value
                .replaceAll("<[^>]*>", " ")
                // eslint-disable-next-line no-control-regex
                .replaceAll("[\\u0000-\\u0008\\u000B\\u000C\\u000E-\\u001F\\u007F]", " ")
                .replaceAll("\\s+", " ")
                .trim();
        return truncate(cleaned, maxLength);
    }

    private static String truncate(String value, int maxLength) {
        if (value == null) {
            return null;
        }
        return value.length() <= maxLength ? value : value.substring(0, maxLength);
    }

    private static String key(String ipAddress) {
        return ipAddress == null || ipAddress.isBlank() ? "unknown" : ipAddress.trim();
    }

    private record Candidate(String question, String answer, boolean managed) {
    }
}
