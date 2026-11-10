package com.roadnet.repository;

import com.roadnet.model.User;
import com.roadnet.model.enums.Role;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long>, JpaSpecificationExecutor<User> {

    List<User> findByRole(Role role);

    Optional<User> findByEmail(String email);

    /**
     * Row-locked read ({@code SELECT ... FOR UPDATE}) used by the points pipeline
     * to serialize concurrent awards for the same member. Without it, two
     * concurrent awards read the same balance and the last writer wins, leaving
     * the ledger total higher than the stored balance.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from User u where u.id = :id")
    Optional<User> findByIdForUpdate(@Param("id") Long id);

    Optional<User> findByUsername(String username);

    Optional<User> findByUsernameOrEmail(String username, String email);

    Optional<User> findByResetToken(String resetToken);

    boolean existsByEmail(String email);

    boolean existsByUsername(String username);

    Optional<User> findFirstByReferralCode(String referralCode);

    List<User> findByReferredById(Long referredById);

    List<User> findTop6ByUsernameContainingIgnoreCase(String username);

    List<User> findTop6ByDisplayNameContainingIgnoreCase(String displayName);

    List<User> findByCityIgnoreCase(String city);

    /**
     * Everyone who has opted into being found, backing the "Add friends"
     * directory. The privacy flags are part of the query rather than an
     * in-memory filter so the list cannot silently grow to include members who
     * chose to stay hidden.
     */
    // The casts matter: :query and :city are first compared against null
    // (":query is null"), which gives Hibernate no type context, so it bound them
    // as bytea. Postgres then evaluated '%' || bytea and lower(bytea) threw
    // "function lower(bytea) does not exist", failing the whole Add Friends
    // directory with a 500. Casting pins them to string.
    @Query("""
            select u from User u
            where u.role = com.roadnet.model.enums.Role.USER
              and u.status = com.roadnet.model.enums.UserStatus.ACTIVE
              and u.profileCompleted = true
              and u.discoverable = true
              and u.showProfileInDiscover = true
              and (cast(:query as string) is null
                   or lower(u.displayName) like lower(concat('%', cast(:query as string), '%'))
                   or lower(u.username) like lower(concat('%', cast(:query as string), '%'))
                   or lower(coalesce(u.city, '')) like lower(concat('%', cast(:query as string), '%')))
              and (cast(:city as string) is null
                   or lower(coalesce(u.city, '')) = lower(cast(:city as string)))
            order by u.displayName asc
            """)
    List<User> findDiscoverableDirectory(@Param("query") String query, @Param("city") String city,
                                         Pageable pageable);
}
