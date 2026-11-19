package com.roadnet.repository.fantasy;

import com.roadnet.model.fantasy.FantasyExperience;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface FantasyExperienceRepository extends JpaRepository<FantasyExperience, Long> {

    Optional<FantasyExperience> findByIdAndDeletedAtIsNull(Long id);

    /** The owner's own list, any status, most recently edited first. */
    List<FantasyExperience> findByOwnerIdAndDeletedAtIsNullOrderByUpdatedAtDesc(Long ownerId);

    /** The owner's own list filtered by a lifecycle status. */
    List<FantasyExperience> findByOwnerIdAndStatusAndDeletedAtIsNullOrderByUpdatedAtDesc(
            Long ownerId, FantasyExperience.FantasyStatus status);

    /** Moderation queue: awaiting review, oldest first. */
    List<FantasyExperience> findByStatusOrderByCreatedAtAsc(FantasyExperience.FantasyStatus status);

    long countByStatus(FantasyExperience.FantasyStatus status);

    /**
     * Browse the catalogue for a viewer, excluding anything they are not
     * allowed to see <em>at the query level</em> (spec §9: hidden/blocked
     * content must be excluded from search and recommendations too).
     *
     * <p>Visibility rule: an idea is visible when it is PUBLIC, owned by the
     * viewer, or CONNECTIONS-only and owned by someone the viewer is connected
     * to. Blocked owners (either direction) are always excluded.
     *
     * <p>Callers must pass non-empty collections for {@code connectedOwnerIds}
     * and {@code blockedOwnerIds} (use a {@code -1} sentinel when the real set
     * is empty) so the {@code IN} / {@code NOT IN} clauses behave.
     */
    @Query("""
            SELECT e FROM FantasyExperience e
            WHERE e.deletedAt IS NULL
              AND e.status = :status
              AND e.ownerId NOT IN :blockedOwnerIds
              AND (:categoryId IS NULL OR e.category.id = :categoryId)
              AND (:adultAllowed = true OR e.category.requiresAdultGate = false)
              AND (:city IS NULL OR LOWER(e.locationCity) = LOWER(CAST(:city AS string)))
              AND (:participation IS NULL OR e.participationType = :participation)
              AND (:q IS NULL
                   OR LOWER(e.title) LIKE LOWER(CONCAT('%', CAST(:q AS string), '%'))
                   OR LOWER(e.description) LIKE LOWER(CONCAT('%', CAST(:q AS string), '%'))
                   OR LOWER(e.intendedOutcome) LIKE LOWER(CONCAT('%', CAST(:q AS string), '%')))
              AND (e.visibility = :publicVis
                   OR e.ownerId = :viewerId
                   OR (e.visibility = :connectionsVis AND e.ownerId IN :connectedOwnerIds))
            """)
    Page<FantasyExperience> browse(@Param("viewerId") Long viewerId,
                                   @Param("status") FantasyExperience.FantasyStatus status,
                                   @Param("publicVis") FantasyExperience.FantasyVisibility publicVis,
                                   @Param("connectionsVis") FantasyExperience.FantasyVisibility connectionsVis,
                                   @Param("connectedOwnerIds") List<Long> connectedOwnerIds,
                                   @Param("blockedOwnerIds") List<Long> blockedOwnerIds,
                                   @Param("categoryId") Long categoryId,
                                   @Param("adultAllowed") boolean adultAllowed,
                                   @Param("city") String city,
                                   @Param("participation") FantasyExperience.FantasyParticipationType participation,
                                   @Param("q") String q,
                                   Pageable pageable);
}
