package com.roadnet.service;

import com.roadnet.dto.fantasy.FantasyExperienceResponse;
import com.roadnet.model.User;
import com.roadnet.model.fantasy.FantasyCategory;
import com.roadnet.repository.fantasy.FantasyCategoryRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * A rule-based fantasy assistant. It only ever suggests published, visible
 * ideas from the catalogue and never exposes private profiles or journals.
 * No external AI service is called, so no personal data leaves the platform.
 */
@Service
public class FantasyAssistantService {

    private final FantasyCategoryRepository categories;
    private final FantasyService fantasy;

    public FantasyAssistantService(FantasyCategoryRepository categories, FantasyService fantasy) {
        this.categories = categories;
        this.fantasy = fantasy;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> ask(User viewer, String message) {
        fantasy.requireAdult(viewer);
        String text = message.toLowerCase(Locale.ROOT);

        List<String> suggestions = new ArrayList<>();
        List<FantasyExperienceResponse> ideas = new ArrayList<>();
        String reply;

        if (containsAny(text, "safe", "safety", "scared", "consent", "comfort")) {
            reply = "Your comfort comes first. Agree on boundaries before anything else, meet in a public place "
                    + "the first time, tell a trusted friend where you are going, and remember that you can leave "
                    + "at any time. Consent must be explicit and can be withdrawn.";
            suggestions.add("Open the Safety Centre checklist");
            suggestions.add("Add your boundaries to your fantasy profile");
        } else if (containsAny(text, "profile", "about me", "bio")) {
            reply = "A clear profile helps the right people find you. Add what you are curious about, the tone "
                    + "you want (slow, playful, adventurous), and your boundaries. Keep visibility private until "
                    + "you feel ready.";
            suggestions.add("Complete your fantasy profile");
            suggestions.add("Preview how your profile appears");
        } else if (containsAny(text, "plan", "calendar", "date", "when")) {
            reply = "You can turn an idea into a private plan on your calendar. Add a time, confirm the safety "
                    + "checklist, then complete the consent step before confirming. Plans are reminders, not bookings.";
            suggestions.add("Create a plan in the planner");
            suggestions.add("Review your upcoming plans");
        } else if (containsAny(text, "match", "people", "someone", "connect")) {
            reply = "Matches are suggestions based on what you voluntarily share, like interests and categories. "
                    + "A high score is not consent and does not permit contact. You choose whether to save, hide "
                    + "or block anyone.";
            suggestions.add("Refresh your matches");
            suggestions.add("Add more interests to improve matches");
        } else {
            FantasyCategory category = bestCategory(text, viewer);
            if (category != null) {
                reply = "Here are published ideas in " + category.getName()
                        + ". Open one to read the details, save it, or add it to a collection.";
                ideas.addAll(fantasy.browse(viewer, category.getId(), null, null, null, 0, 3).getContent());
                suggestions.add("Browse all " + category.getName().toLowerCase(Locale.ROOT));
            } else {
                reply = "I can help you find ideas, shape your profile, plan an experience, or think through "
                        + "safety and consent. Tell me what you are curious about.";
                ideas.addAll(fantasy.browse(viewer, null, null, null, null, 0, 3).getContent());
            }
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("reply", reply);
        result.put("suggestions", suggestions);
        result.put("ideas", ideas);
        result.put("disclaimer", "The assistant offers general suggestions only. It never grants consent "
                + "and never contacts anyone on your behalf.");
        return result;
    }

    private FantasyCategory bestCategory(String text, User viewer) {
        FantasyCategory best = null;
        int bestHits = 0;
        boolean adultAllowed = fantasy.adultCategoryAccessAllowed(viewer);
        for (FantasyCategory category : categories.findByActiveTrueOrderByDisplayOrderAsc()) {
            if (category.isRequiresAdultGate() && !adultAllowed) continue;
            int hits = 0;
            for (String word : (category.getName() + " " + category.getSlug()).toLowerCase(Locale.ROOT)
                    .split("[^a-z]+")) {
                if (word.length() > 3 && text.contains(word)) hits++;
            }
            if (hits > bestHits) {
                bestHits = hits;
                best = category;
            }
        }
        return best;
    }

    private static boolean containsAny(String text, String... needles) {
        for (String needle : needles) if (text.contains(needle)) return true;
        return false;
    }
}
