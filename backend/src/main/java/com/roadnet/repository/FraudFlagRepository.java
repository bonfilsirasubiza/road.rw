package com.roadnet.repository;

import com.roadnet.model.FraudFlag;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface FraudFlagRepository extends JpaRepository<FraudFlag, Long> {
    List<FraudFlag> findByStatusOrderByCreatedAtDesc(String status);
    List<FraudFlag> findAllByOrderByCreatedAtDesc();
}
