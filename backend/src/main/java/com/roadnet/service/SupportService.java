package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.SupportTicket;
import com.roadnet.model.enums.SupportTicketStatus;
import com.roadnet.repository.SupportTicketRepository;
import com.roadnet.repository.UserRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@Service
public class SupportService {

    private final SupportTicketRepository ticketRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;

    public SupportService(SupportTicketRepository ticketRepository,
                          UserRepository userRepository,
                          AuditService auditService) {
        this.ticketRepository = ticketRepository;
        this.userRepository = userRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> listTickets(String status, int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);

        List<SupportTicket> tickets;
        long total;
        if (status != null && !status.isBlank()) {
            try {
                SupportTicketStatus s = SupportTicketStatus.valueOf(status.toUpperCase());
                tickets = ticketRepository.findByStatusOrderByCreatedAtDesc(s);
            } catch (IllegalArgumentException e) {
                tickets = ticketRepository.findAllByOrderByCreatedAtDesc();
            }
        } else {
            tickets = ticketRepository.findAllByOrderByCreatedAtDesc();
        }
        total = tickets.size();
        int from = safePage * safeSize;
        int to = Math.min(from + safeSize, tickets.size());
        List<SupportTicket> pageContent = from < tickets.size() ? tickets.subList(from, to) : List.of();
        return Map.of("content", pageContent, "totalElements", total, "page", safePage, "size", safeSize);
    }

    @Transactional
    public Map<String, String> assignTicket(Long adminUserId, Long ticketId, String ip) {
        SupportTicket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ApiException("Ticket not found", HttpStatus.NOT_FOUND));
        ticket.setAssignedAdminId(adminUserId);
        ticket.setStatus(SupportTicketStatus.PENDING);
        ticketRepository.save(ticket);
        auditService.record(adminUserId, "ASSIGN_TICKET", "SUPPORT_TICKET",
                String.valueOf(ticketId), null, Map.of("assignedTo", adminUserId), ip);
        return Map.of("status", "assigned");
    }

    @Transactional
    public Map<String, String> updateTicketStatus(Long adminUserId, Long ticketId, String newStatus, String ip) {
        SupportTicket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ApiException("Ticket not found", HttpStatus.NOT_FOUND));
        SupportTicketStatus before = ticket.getStatus();
        try {
            ticket.setStatus(SupportTicketStatus.valueOf(newStatus.toUpperCase()));
        } catch (IllegalArgumentException e) {
            throw new ApiException("Invalid status: " + newStatus, HttpStatus.BAD_REQUEST);
        }
        ticketRepository.save(ticket);
        auditService.record(adminUserId, "UPDATE_TICKET_STATUS", "SUPPORT_TICKET",
                String.valueOf(ticketId), Map.of("status", before.name()),
                Map.of("status", ticket.getStatus().name()), ip);
        return Map.of("status", ticket.getStatus().name());
    }
}
