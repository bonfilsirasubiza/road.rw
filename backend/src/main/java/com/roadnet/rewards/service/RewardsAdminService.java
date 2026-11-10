package com.roadnet.rewards.service;

import com.roadnet.model.organization.Organization;
import com.roadnet.rewards.model.EventBookingStatus;
import com.roadnet.rewards.model.PointsAction;
import com.roadnet.rewards.model.PointsTransaction;
import com.roadnet.rewards.model.RoadEvent;
import com.roadnet.rewards.model.RoadCard;
import com.roadnet.rewards.model.SponsorLevel;
import com.roadnet.rewards.repository.EventBookingRepository;
import com.roadnet.rewards.repository.PointsTransactionRepository;
import com.roadnet.rewards.repository.RoadCardRepository;
import com.roadnet.rewards.repository.RoadEventRepository;
import com.roadnet.rewards.repository.WalletLedgerEntryRepository;
import com.roadnet.repository.organization.OrganizationRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Admin views for the reward economy (STRATEGY §14 governing dashboard).
 */
@Service
public class RewardsAdminService {

    private final PointsTransactionRepository pointsRepository;
    private final WalletLedgerEntryRepository ledgerRepository;
    private final RoadCardRepository cardRepository;
    private final RoadEventRepository eventRepository;
    private final EventBookingRepository bookingRepository;
    private final RewardsCoreService core;

    private final OrganizationRepository organizationRepository;

    public RewardsAdminService(PointsTransactionRepository pointsRepository,
                               WalletLedgerEntryRepository ledgerRepository,
                               RoadCardRepository cardRepository,
                               RoadEventRepository eventRepository,
                               EventBookingRepository bookingRepository,
                               RewardsCoreService core,
                               OrganizationRepository organizationRepository) {
        this.pointsRepository = pointsRepository;
        this.ledgerRepository = ledgerRepository;
        this.cardRepository = cardRepository;
        this.eventRepository = eventRepository;
        this.bookingRepository = bookingRepository;
        this.core = core;
        this.organizationRepository = organizationRepository;
    }

    @Transactional
    public Map<String, Object> bonusPoints(Long userId, long amount, String reason) {
        return core.bonusPoints(userId, amount, reason);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> dashboard() {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("pointsIssued", pointsRepository.count());
        out.put("pointsByAction", actionBreakdown());
        out.put("walletLedgerEntries", ledgerRepository.count());
        out.put("cardsCatalogue", cardRepository.count());
        out.put("eventsActive", eventRepository.countByActiveTrue());
        out.put("bookings", bookingRepository.count());
        out.put("attended", bookingRepository.countByStatus(EventBookingStatus.ATTENDED));
        return out;
    }

    private Map<String, Object> actionBreakdown() {
        Map<String, Object> rows = new LinkedHashMap<>();
        for (PointsAction a : PointsAction.values()) {
            rows.put(a.name(), pointsRepository.countByAction(a));
        }
        return rows;
    }

    @Transactional(readOnly = true)
    public Page<PointsTransaction> ledger(int page, int size) {
        return pointsRepository.findAll(org.springframework.data.domain.PageRequest.of(page, size));
    }

    @Transactional(readOnly = true)
    public List<RoadCard> cards() {
        return cardRepository.findByActiveTrueOrderByCategoryAscDenominationAsc();
    }

    @Transactional(readOnly = true)
    public List<RoadEvent> events() {
        return eventRepository.findByActiveTrueOrderByStartsAtAsc();
    }

    @Transactional(readOnly = true)
    public Page<?> walletLedger(int page, int size) {
        return ledgerRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(page, size));
    }

    // ---------- Sponsorship ----------

    @Transactional(readOnly = true)
    public List<Organization> listPotentialSponsors() {
        return organizationRepository.findAllByOrderByBusinessNameAsc();
    }

    @Transactional
    public RoadEvent assignSponsor(Long eventId, Long sponsorId, SponsorLevel level) {
        RoadEvent event = eventRepository.findById(eventId)
                .orElseThrow(() -> new com.roadnet.exception.ApiException("Event not found",
                        org.springframework.http.HttpStatus.NOT_FOUND));
        Organization sponsor = null;
        if (sponsorId != null) {
            sponsor = organizationRepository.findById(sponsorId)
                    .orElseThrow(() -> new com.roadnet.exception.ApiException("Organization not found",
                            org.springframework.http.HttpStatus.NOT_FOUND));
        }
        event.setSponsor(sponsor);
        event.setSponsorLevel(level);
        return eventRepository.save(event);
    }

    @Transactional
    public RoadEvent removeSponsor(Long eventId) {
        RoadEvent event = eventRepository.findById(eventId)
                .orElseThrow(() -> new com.roadnet.exception.ApiException("Event not found",
                        org.springframework.http.HttpStatus.NOT_FOUND));
        event.setSponsor(null);
        event.setSponsorLevel(null);
        return eventRepository.save(event);
    }
}