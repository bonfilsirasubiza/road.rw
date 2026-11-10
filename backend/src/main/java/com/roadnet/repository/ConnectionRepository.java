package com.roadnet.repository;

import com.roadnet.model.Connection;
import com.roadnet.model.enums.ConnectionType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ConnectionRepository extends JpaRepository<Connection, Long> {

    Optional<Connection> findByConnectionCode(String connectionCode);

    List<Connection> findAllByOrderByCreatedAtDesc();

    boolean existsByUserAIdAndUserBId(Long userAId, Long userBId);

    boolean existsByUserAIdAndUserBIdAndActiveTrue(Long userAId, Long userBId);

    boolean existsByUserBIdAndUserAIdAndActiveTrue(Long userBId, Long userAId);

    Optional<Connection> findByUserAIdOrUserBIdAndActiveTrue(Long userAId, Long userBId);

    boolean existsByUserAIdAndActiveTrue(Long userAId);

    boolean existsByUserBIdAndActiveTrue(Long userBId);

    /**
     * The one-partner rule is scoped to MATCH connections only — friendships do
     * not consume a member's single match slot.
     */
    @Query("""
            select (count(c) > 0) from Connection c
            where c.active = true
              and c.connectionType = com.roadnet.model.enums.ConnectionType.MATCH
              and (c.userAId = :userId or c.userBId = :userId)
            """)
    boolean existsActiveMatchForUser(@Param("userId") Long userId);

    /** Any active connection (match or friend) between the two members. */
    @Query("""
            select (count(c) > 0) from Connection c
            where c.active = true
              and ((c.userAId = :userAId and c.userBId = :userBId)
                or (c.userAId = :userBId and c.userBId = :userAId))
            """)
    boolean existsActiveConnectionBetween(@Param("userAId") Long userAId, @Param("userBId") Long userBId);

    List<Connection> findByUserAIdOrUserBId(Long userAId, Long userBId);

    /** Active connections ordered newest first, used to build the chat list. */
    @Query("""
            select c from Connection c
            where c.active = true and (c.userAId = :userId or c.userBId = :userId)
            order by c.createdAt desc
            """)
    List<Connection> findActiveByUserOrderByCreatedAtDesc(@Param("userId") Long userId);

    long countByActiveTrue();

    long countByActiveTrueAndConnectionType(ConnectionType connectionType);

    @Query("""
            select count(c) from Connection c
            where c.active = true and (c.userAId = :userId or c.userBId = :userId)
            """)
    long countActiveConnectionsForUser(@Param("userId") Long userId);
}
