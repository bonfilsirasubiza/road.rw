package com.roadnet.repository;

import com.roadnet.model.ConsentLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ConsentLogRepository extends JpaRepository<ConsentLog, Long> {
    List<ConsentLog> findByUserIdOrderByAcceptedAtDesc(Long userId);
}
