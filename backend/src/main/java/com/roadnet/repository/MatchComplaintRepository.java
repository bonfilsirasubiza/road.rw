package com.roadnet.repository;

import com.roadnet.model.MatchComplaint;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MatchComplaintRepository extends JpaRepository<MatchComplaint, Long> {
    List<MatchComplaint> findAllByOrderByCreatedAtDesc();
    List<MatchComplaint> findByStatusOrderByCreatedAtDesc(String status);
}
