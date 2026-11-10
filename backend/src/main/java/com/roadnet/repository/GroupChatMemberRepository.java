package com.roadnet.repository;

import com.roadnet.model.GroupChatMember;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface GroupChatMemberRepository extends JpaRepository<GroupChatMember, Long> {

    List<GroupChatMember> findByGroupIdOrderByJoinedAtAsc(Long groupId);

    List<GroupChatMember> findByUserIdOrderByJoinedAtDesc(Long userId);

    GroupChatMember findByGroupIdAndUserId(Long groupId, Long userId);

    boolean existsByGroupIdAndUserId(Long groupId, Long userId);

    long countByGroupId(Long groupId);
}
