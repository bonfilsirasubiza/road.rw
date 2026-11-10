package com.roadnet.repository;

import com.roadnet.model.ConnectionDispute;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ConnectionDisputeRepository extends JpaRepository<ConnectionDispute, Long> {
    List<ConnectionDispute> findByConnectionId(Long connectionId);
    List<ConnectionDispute> findAllByStatusOrderByCreatedAtDesc(String status);
}
