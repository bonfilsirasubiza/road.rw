package com.roadnet.repository;

import com.roadnet.model.MomentComment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MomentCommentRepository extends JpaRepository<MomentComment, Long> {

    List<MomentComment> findByMomentIdOrderByCreatedAtAsc(Long momentId);

    long countByMomentId(Long momentId);
}
