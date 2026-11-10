package com.roadnet.repository;

import com.roadnet.model.AdminNote;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AdminNoteRepository extends JpaRepository<AdminNote, Long> {
    List<AdminNote> findByUserIdOrderByCreatedAtDesc(Long userId);
}