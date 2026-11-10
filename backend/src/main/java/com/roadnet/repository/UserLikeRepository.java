package com.roadnet.repository;

import com.roadnet.model.UserLike;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;

public interface UserLikeRepository extends JpaRepository<UserLike, Long> {

    boolean existsByLikerIdAndLikedId(Long likerId, Long likedId);

    long countByLikerIdAndCreatedAtBetween(Long likerId, LocalDateTime from, LocalDateTime to);
}