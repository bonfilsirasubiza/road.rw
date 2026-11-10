package com.roadnet.repository;

import com.roadnet.model.Moment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MomentRepository extends JpaRepository<Moment, Long> {

    List<Moment> findAllByOrderByCreatedAtDesc();
}
