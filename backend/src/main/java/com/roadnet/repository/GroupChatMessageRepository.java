package com.roadnet.repository;

import com.roadnet.model.GroupChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface GroupChatMessageRepository extends JpaRepository<GroupChatMessage, Long> {

    List<GroupChatMessage> findByGroupIdAndDeletedFalseOrderByCreatedAtAsc(Long groupId);

    List<GroupChatMessage> findByGroupIdAndSenderIdAndDeletedFalseOrderByCreatedAtAsc(Long groupId, Long senderId);

    long countByGroupId(Long groupId);
}
