package com.roadnet.repository.fantasy;

import com.roadnet.model.fantasy.FantasyInvitation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface FantasyInvitationRepository extends JpaRepository<FantasyInvitation, Long> {

    Optional<FantasyInvitation> findByExperienceIdAndInviteeIdAndStatus(
            Long experienceId, Long inviteeId, FantasyInvitation.FantasyInvitationStatus status);

    boolean existsByExperienceIdAndInviteeIdAndStatus(
            Long experienceId, Long inviteeId, FantasyInvitation.FantasyInvitationStatus status);

    List<FantasyInvitation> findByInviteeIdOrderByCreatedAtDesc(Long inviteeId);

    List<FantasyInvitation> findByInviterIdOrderByCreatedAtDesc(Long inviterId);

    List<FantasyInvitation> findByExperienceId(Long experienceId);

    long countByInviteeIdAndStatus(Long inviteeId, FantasyInvitation.FantasyInvitationStatus status);

    /** Daily invitation rate limit: how many invitations this user has sent since a cutoff. */
    long countByInviterIdAndCreatedAtAfter(Long inviterId, LocalDateTime since);

    /** Sweep for the expiry job: all still-PENDING invitations whose deadline has passed. */
    @Query("SELECT f FROM FantasyInvitation f WHERE f.status = 'PENDING' AND f.expiresAt IS NOT NULL AND f.expiresAt < :now")
    List<FantasyInvitation> findExpiredPending(@Param("now") LocalDateTime now);
}
