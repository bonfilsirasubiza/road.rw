package com.roadnet.repository;

import com.roadnet.model.NotificationTemplate;
import com.roadnet.model.enums.NotificationChannel;
import com.roadnet.model.enums.NotificationEventType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface NotificationTemplateRepository extends JpaRepository<NotificationTemplate, Long> {
    List<NotificationTemplate> findAllByOrderByEventTypeAsc();
    Optional<NotificationTemplate> findByEventTypeAndChannel(NotificationEventType eventType, NotificationChannel channel);
}
