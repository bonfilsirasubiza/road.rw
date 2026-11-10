package com.roadnet.repository;

import com.roadnet.model.SupportMessage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SupportMessageRepository extends JpaRepository<SupportMessage, Long> {

    List<SupportMessage> findByDeletedAtIsNullOrderByCreatedAtDesc();
}
