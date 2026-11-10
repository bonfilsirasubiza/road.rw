package com.roadnet.repository;

import com.roadnet.model.PassportTrip;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface PassportTripRepository extends JpaRepository<PassportTrip, Long> {

    Optional<PassportTrip> findByUserId(Long userId);

    List<PassportTrip> findByActiveTrue();

    List<PassportTrip> findByUserIdInAndActiveTrue(Collection<Long> userIds);
}
