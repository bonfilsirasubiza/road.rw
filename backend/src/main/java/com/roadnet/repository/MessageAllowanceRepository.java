package com.roadnet.repository;

import com.roadnet.model.MessageAllowance;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MessageAllowanceRepository extends JpaRepository<MessageAllowance, Long> {
}