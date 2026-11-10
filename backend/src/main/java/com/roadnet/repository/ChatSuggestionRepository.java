package com.roadnet.repository;

import com.roadnet.model.ChatSuggestion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ChatSuggestionRepository extends JpaRepository<ChatSuggestion, Long> {

    List<ChatSuggestion> findByUser_IdAndReadAtIsNullOrderByCreatedAtDesc(Long userId);

    List<ChatSuggestion> findByUser_IdOrderByCreatedAtDesc(Long userId);
}