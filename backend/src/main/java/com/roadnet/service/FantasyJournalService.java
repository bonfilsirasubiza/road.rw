package com.roadnet.service;

import com.roadnet.dto.fantasy.FantasyJournalRequest;
import com.roadnet.dto.fantasy.FantasyJournalResponse;
import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.model.fantasy.FantasyJournalEntry;
import com.roadnet.repository.fantasy.FantasyExperienceRepository;
import com.roadnet.repository.fantasy.FantasyJournalRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

/** Private-by-default journal for reflecting on fantasies and ideas. */
@Service
public class FantasyJournalService {

    private final FantasyJournalRepository journal;
    private final FantasyExperienceRepository experiences;
    private final FantasyService fantasy;

    public FantasyJournalService(FantasyJournalRepository journal,
                                 FantasyExperienceRepository experiences,
                                 FantasyService fantasy) {
        this.journal = journal;
        this.experiences = experiences;
        this.fantasy = fantasy;
    }

    @Transactional(readOnly = true)
    public List<FantasyJournalResponse> list(User viewer) {
        fantasy.requireAdult(viewer);
        return journal.findByUserIdOrderByEntryDateDescCreatedAtDesc(viewer.getId()).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public FantasyJournalResponse create(User viewer, FantasyJournalRequest req) {
        fantasy.requireAdult(viewer);
        requireVisibleExperience(viewer, req.experienceId());
        FantasyJournalEntry entry = new FantasyJournalEntry();
        entry.setUserId(viewer.getId());
        apply(entry, req);
        return toResponse(journal.save(entry));
    }

    @Transactional
    public FantasyJournalResponse update(User viewer, Long id, FantasyJournalRequest req) {
        fantasy.requireAdult(viewer);
        FantasyJournalEntry entry = requireOwned(viewer, id);
        requireVisibleExperience(viewer, req.experienceId());
        apply(entry, req);
        return toResponse(journal.save(entry));
    }

    @Transactional
    public void delete(User viewer, Long id) {
        fantasy.requireAdult(viewer);
        journal.delete(requireOwned(viewer, id));
    }

    private FantasyJournalEntry requireOwned(User viewer, Long id) {
        return journal.findByIdAndUserId(id, viewer.getId()).orElseThrow(() ->
                new ApiException("Journal entry not found", HttpStatus.NOT_FOUND, "ENTRY_NOT_FOUND"));
    }

    private void requireVisibleExperience(User viewer, Long experienceId) {
        if (experienceId == null) return;
        fantasy.getDetail(viewer, experienceId);
    }

    private void apply(FantasyJournalEntry entry, FantasyJournalRequest req) {
        entry.setTitle(req.title().trim());
        entry.setBody(req.body().trim());
        entry.setMood(blankToNull(req.mood()));
        entry.setEntryDate(req.entryDate() == null ? LocalDate.now() : req.entryDate());
        entry.setPrivateEntry(req.privateEntry() == null || Boolean.TRUE.equals(req.privateEntry()));
        entry.setExperienceId(req.experienceId());
    }

    private FantasyJournalResponse toResponse(FantasyJournalEntry entry) {
        String title = entry.getExperienceId() == null ? null
                : experiences.findByIdAndDeletedAtIsNull(entry.getExperienceId())
                        .map(e -> e.getTitle()).orElse(null);
        return new FantasyJournalResponse(entry.getId(), entry.getExperienceId(), title,
                entry.getTitle(), entry.getBody(), entry.getMood(), entry.getEntryDate(),
                entry.isPrivateEntry(), entry.getCreatedAt(), entry.getUpdatedAt());
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
