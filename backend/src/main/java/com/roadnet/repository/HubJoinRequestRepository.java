package com.roadnet.repository;

import com.roadnet.model.HubJoinRequest;
import com.roadnet.model.enums.HubJoinRequestStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface HubJoinRequestRepository extends JpaRepository<HubJoinRequest, Long> {

    Optional<HubJoinRequest> findByUserIdAndCityIgnoreCase(Long userId, String city);

    Optional<HubJoinRequest> findByUserIdAndCityIgnoreCaseAndStatus(Long userId, String city, HubJoinRequestStatus status);

    List<HubJoinRequest> findByStatusOrderByRequestedAtAsc(HubJoinRequestStatus status);

    List<HubJoinRequest> findByStatusAndCityIgnoreCaseOrderByRequestedAtAsc(HubJoinRequestStatus status, String city);

    List<HubJoinRequest> findByUserId(Long userId);
}
