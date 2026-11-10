package com.roadnet.repository;

import com.roadnet.model.ChatbotQuestion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ChatbotQuestionRepository extends JpaRepository<ChatbotQuestion, Long> {

    List<ChatbotQuestion> findByDeletedAtIsNullOrderBySortOrderAscIdAsc();

    List<ChatbotQuestion> findByDeletedAtIsNullAndActiveTrueOrderBySortOrderAscIdAsc();
}
