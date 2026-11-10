package com.roadnet.repository;

import com.roadnet.model.NotificationLog;
import com.roadnet.model.enums.NotificationLogStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface NotificationLogRepository extends JpaRepository<NotificationLog, Long> {
    List<NotificationLog> findByStatusOrderByCreatedAtDesc(NotificationLogStatus status);
    List<NotificationLog> findAllByOrderByCreatedAtDesc();
    long countByStatus(NotificationLogStatus status);
}
