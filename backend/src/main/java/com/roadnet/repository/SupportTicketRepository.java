package com.roadnet.repository;

import com.roadnet.model.SupportTicket;
import com.roadnet.model.enums.SupportTicketStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SupportTicketRepository extends JpaRepository<SupportTicket, Long> {
    List<SupportTicket> findByStatusOrderByCreatedAtDesc(SupportTicketStatus status);
    List<SupportTicket> findAllByOrderByCreatedAtDesc();
    long countByStatus(SupportTicketStatus status);
}
