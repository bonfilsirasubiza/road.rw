package com.roadnet.service;

import com.roadnet.dto.fantasy.FantasyPlanRequest;
import com.roadnet.dto.fantasy.FantasyPlanResponse;
import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.model.enums.NotificationType;
import com.roadnet.model.fantasy.FantasyExperience;
import com.roadnet.model.fantasy.FantasyPlan;
import com.roadnet.repository.BlockRelationshipRepository;
import com.roadnet.repository.UserBlockRepository;
import com.roadnet.repository.UserRepository;
import com.roadnet.repository.fantasy.FantasyExperienceRepository;
import com.roadnet.repository.fantasy.FantasyPlanRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Period;
import java.util.List;

/** The Fantasy Calendar: plans are reminders, never bookings or payments. */
@Service
public class FantasyPlanService {

    private static final int ADULT_MIN_AGE = 18;

    private final FantasyPlanRepository plans;
    private final FantasyExperienceRepository experiences;
    private final UserRepository users;
    private final UserBlockRepository userBlocks;
    private final BlockRelationshipRepository blockRelationships;
    private final NotificationService notifications;
    private final FantasyService fantasy;

    public FantasyPlanService(FantasyPlanRepository plans,
                              FantasyExperienceRepository experiences,
                              UserRepository users,
                              UserBlockRepository userBlocks,
                              BlockRelationshipRepository blockRelationships,
                              NotificationService notifications,
                              FantasyService fantasy) {
        this.plans = plans;
        this.experiences = experiences;
        this.users = users;
        this.userBlocks = userBlocks;
        this.blockRelationships = blockRelationships;
        this.notifications = notifications;
        this.fantasy = fantasy;
    }

    @Transactional(readOnly = true)
    public List<FantasyPlanResponse> list(User viewer, LocalDateTime from, LocalDateTime to) {
        fantasy.requireAdult(viewer);
        List<FantasyPlan> rows = (from != null && to != null)
                ? plans.findByUserIdAndScheduledAtBetweenOrderByScheduledAtAsc(viewer.getId(), from, to)
                : plans.findByUserIdOrderByScheduledAtAsc(viewer.getId());
        return rows.stream().map(this::toResponse).toList();
    }

    @Transactional
    public FantasyPlanResponse create(User viewer, FantasyPlanRequest req) {
        fantasy.requireAdult(viewer);
        requireSafetyFirst(req);
        if (req.scheduledAt().isBefore(LocalDateTime.now().minusMinutes(1))) {
            throw new ApiException("Choose a future date and time", HttpStatus.BAD_REQUEST, "PAST_DATE");
        }
        if (req.experienceId() != null) fantasy.getDetail(viewer, req.experienceId());
        validatePartner(viewer, req.partnerUserId());
        FantasyPlan plan = new FantasyPlan();
        plan.setUserId(viewer.getId());
        plan.setStatus(FantasyPlan.PlanStatus.PLANNED);
        apply(plan, req);
        FantasyPlan saved = plans.save(plan);
        if (saved.getPartnerUserId() != null) {
            notifications.createNotification(saved.getPartnerUserId(), NotificationType.FANTASY_PLAN_CREATED,
                    "A plan mentions you",
                    viewer.getDisplayName() + " added \u201C" + saved.getTitle() + "\u201D to their fantasy calendar.",
                    saved.getId(), NotificationAction.FANTASY_PLANS);
        }
        return toResponse(saved);
    }

    @Transactional
    public FantasyPlanResponse update(User viewer, Long id, FantasyPlanRequest req) {
        fantasy.requireAdult(viewer);
        FantasyPlan plan = requireOwned(viewer, id);
        if (plan.getStatus() == FantasyPlan.PlanStatus.COMPLETED
                || plan.getStatus() == FantasyPlan.PlanStatus.CANCELLED) {
            throw new ApiException("This plan can no longer be edited", HttpStatus.BAD_REQUEST, "PLAN_CLOSED");
        }
        requireSafetyFirst(req);
        if (req.experienceId() != null) fantasy.getDetail(viewer, req.experienceId());
        validatePartner(viewer, req.partnerUserId());
        apply(plan, req);
        return toResponse(plans.save(plan));
    }

    @Transactional
    public FantasyPlanResponse consent(User viewer, Long id) {
        fantasy.requireAdult(viewer);
        FantasyPlan plan = requireOwned(viewer, id);
        if (plan.getStatus() == FantasyPlan.PlanStatus.CANCELLED) {
            throw new ApiException("This plan was cancelled", HttpStatus.BAD_REQUEST, "PLAN_CANCELLED");
        }
        plan.setConsentConfirmed(true);
        return toResponse(plans.save(plan));
    }

    @Transactional
    public FantasyPlanResponse confirm(User viewer, Long id) {
        fantasy.requireAdult(viewer);
        FantasyPlan plan = requireOwned(viewer, id);
        if (!plan.isConsentConfirmed()) {
            throw new ApiException("Complete the consent step before confirming", HttpStatus.BAD_REQUEST, "CONSENT_REQUIRED");
        }
        if (!plan.isSafetyCheckConfirmed()) {
            throw new ApiException("Complete the safety checklist before confirming", HttpStatus.BAD_REQUEST, "SAFETY_REQUIRED");
        }
        plan.setStatus(FantasyPlan.PlanStatus.CONFIRMED);
        return toResponse(plans.save(plan));
    }

    @Transactional
    public FantasyPlanResponse complete(User viewer, Long id) {
        fantasy.requireAdult(viewer);
        FantasyPlan plan = requireOwned(viewer, id);
        if (plan.getStatus() == FantasyPlan.PlanStatus.CANCELLED) {
            throw new ApiException("This plan was cancelled", HttpStatus.BAD_REQUEST, "PLAN_CANCELLED");
        }
        plan.setStatus(FantasyPlan.PlanStatus.COMPLETED);
        return toResponse(plans.save(plan));
    }

    @Transactional
    public FantasyPlanResponse cancel(User viewer, Long id) {
        fantasy.requireAdult(viewer);
        FantasyPlan plan = requireOwned(viewer, id);
        if (plan.getStatus() == FantasyPlan.PlanStatus.COMPLETED) {
            throw new ApiException("This plan is already complete", HttpStatus.BAD_REQUEST, "PLAN_COMPLETED");
        }
        plan.setStatus(FantasyPlan.PlanStatus.CANCELLED);
        FantasyPlan saved = plans.save(plan);
        if (saved.getPartnerUserId() != null) {
            notifications.createNotification(saved.getPartnerUserId(), NotificationType.FANTASY_PLAN_CANCELLED,
                    "A plan was cancelled",
                    "\u201C" + saved.getTitle() + "\u201D was cancelled.", saved.getId(),
                    NotificationAction.FANTASY_PLANS);
        }
        return toResponse(saved);
    }

    @Transactional
    public void delete(User viewer, Long id) {
        fantasy.requireAdult(viewer);
        plans.delete(requireOwned(viewer, id));
    }

    private FantasyPlan requireOwned(User viewer, Long id) {
        return plans.findByIdAndUserId(id, viewer.getId()).orElseThrow(() ->
                new ApiException("Plan not found", HttpStatus.NOT_FOUND, "PLAN_NOT_FOUND"));
    }

    private void requireSafetyFirst(FantasyPlanRequest req) {
        if (!Boolean.TRUE.equals(req.safetyCheckConfirmed())) {
            throw new ApiException("Please review and confirm the safety checklist first",
                    HttpStatus.BAD_REQUEST, "CONSENT_REQUIRED");
        }
    }

    private void validatePartner(User viewer, Long partnerUserId) {
        if (partnerUserId == null) return;
        if (partnerUserId.equals(viewer.getId())) {
            throw new ApiException("You cannot add yourself as a partner", HttpStatus.BAD_REQUEST, "SELF_PARTNER");
        }
        User partner = users.findById(partnerUserId).orElseThrow(() ->
                new ApiException("Member not found", HttpStatus.NOT_FOUND, "MEMBER_NOT_FOUND"));
        if (partner.getDob() == null
                || Period.between(partner.getDob(), LocalDate.now()).getYears() < ADULT_MIN_AGE) {
            throw new ApiException("Plans are for adults aged 18 and over", HttpStatus.FORBIDDEN, "ADULT_ONLY");
        }
        boolean blocked = userBlocks.existsByBlockerIdAndBlockedId(viewer.getId(), partnerUserId)
                || userBlocks.existsByBlockerIdAndBlockedId(partnerUserId, viewer.getId())
                || blockRelationships.findByBlockerUserIdAndBlockedUserId(viewer.getId(), partnerUserId).isPresent()
                || blockRelationships.findByBlockerUserIdAndBlockedUserId(partnerUserId, viewer.getId()).isPresent();
        if (blocked) {
            throw new ApiException("You cannot plan with this member", HttpStatus.FORBIDDEN, "BLOCKED");
        }
    }

    private void apply(FantasyPlan plan, FantasyPlanRequest req) {
        plan.setTitle(req.title().trim());
        plan.setNotes(blankToNull(req.notes()));
        plan.setLocation(blankToNull(req.location()));
        plan.setScheduledAt(req.scheduledAt());
        plan.setExperienceId(req.experienceId());
        plan.setPartnerUserId(req.partnerUserId());
        plan.setSafetyCheckConfirmed(Boolean.TRUE.equals(req.safetyCheckConfirmed()));
    }

    private FantasyPlanResponse toResponse(FantasyPlan plan) {
        String partnerName = plan.getPartnerUserId() == null ? null
                : users.findById(plan.getPartnerUserId()).map(u -> u.getDisplayName()).orElse("A member");
        String experienceTitle = plan.getExperienceId() == null ? null
                : experiences.findByIdAndDeletedAtIsNull(plan.getExperienceId())
                        .map(FantasyExperience::getTitle).orElse(null);
        return new FantasyPlanResponse(plan.getId(), plan.getPartnerUserId(), partnerName,
                plan.getExperienceId(), experienceTitle, plan.getTitle(), plan.getNotes(),
                plan.getLocation(), plan.getScheduledAt(), plan.getStatus().name(),
                plan.isConsentConfirmed(), plan.isSafetyCheckConfirmed(),
                plan.getCreatedAt(), plan.getUpdatedAt());
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
