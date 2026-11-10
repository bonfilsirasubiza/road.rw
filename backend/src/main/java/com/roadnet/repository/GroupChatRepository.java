package com.roadnet.repository;

import com.roadnet.model.GroupChat;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface GroupChatRepository extends JpaRepository<GroupChat, Long> {

    List<GroupChat> findByCityIgnoreCase(String city);

    List<GroupChat> findByCityIgnoreCaseAndActiveTrueOrderByCreatedAtDesc(String city);

    List<GroupChat> findByActiveTrueOrderByCreatedAtDesc();

    GroupChat findByCreatorId(Long creatorId);
}
