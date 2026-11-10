package com.roadnet.repository;

import com.roadnet.model.SecurityEventLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SecurityEventLogRepository extends JpaRepository<SecurityEventLog, Long> {
    Page<SecurityEventLog> findAllByOrderByCreatedAtDesc(Pageable pageable);
    Page<SecurityEventLog> findByTypeOrderByCreatedAtDesc(String type, Pageable pageable);
}
