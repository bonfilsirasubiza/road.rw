package com.roadnet.service;

import com.roadnet.model.User;
import com.roadnet.model.fantasy.FantasySafetyAcknowledgement;
import com.roadnet.repository.fantasy.FantasySafetyAcknowledgementRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Persisted Fantasy Safety Centre acknowledgements. */
@Service
public class FantasySafetyService {

    public static final String CHECKLIST_VERSION = "v1";

    private static final List<String> CHECKLIST = List.of(
            "I will only do what I genuinely want, and I can change my mind at any time.",
            "I will agree on boundaries with the other person before meeting.",
            "I will meet in a public place and tell a trusted friend where I am going.",
            "I will not share my address, financial details or identity documents early.",
            "I understand that gifts, payments or a high match score never imply consent.",
            "I know how to report or block someone, and I will use it if I feel unsafe."
    );

    private final FantasySafetyAcknowledgementRepository acknowledgements;
    private final FantasyService fantasy;

    public FantasySafetyService(FantasySafetyAcknowledgementRepository acknowledgements,
                                FantasyService fantasy) {
        this.acknowledgements = acknowledgements;
        this.fantasy = fantasy;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> state(User viewer) {
        fantasy.requireAdult(viewer);
        FantasySafetyAcknowledgement ack = acknowledgements
                .findByUserIdAndChecklistVersion(viewer.getId(), CHECKLIST_VERSION).orElse(null);
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("checklistVersion", CHECKLIST_VERSION);
        result.put("items", CHECKLIST);
        result.put("acknowledged", ack != null);
        result.put("acknowledgedAt", ack == null ? null : ack.getAcknowledgedAt());
        result.put("notice", "The Fantasy Centre is for adults 18+. Consent is explicit, mutual and "
                + "withdrawable. You are never obligated to continue.");
        result.put("reporting", "You can report or block anyone from a match, an invitation or the Safety page.");
        return result;
    }

    @Transactional
    public Map<String, Object> acknowledge(User viewer) {
        fantasy.requireAdult(viewer);
        acknowledgements.findByUserIdAndChecklistVersion(viewer.getId(), CHECKLIST_VERSION)
                .orElseGet(() -> {
                    FantasySafetyAcknowledgement ack = new FantasySafetyAcknowledgement();
                    ack.setUserId(viewer.getId());
                    ack.setChecklistVersion(CHECKLIST_VERSION);
                    return acknowledgements.save(ack);
                });
        return state(viewer);
    }
}
