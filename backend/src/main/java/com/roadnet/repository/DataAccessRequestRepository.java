package com.roadnet.repository;

import com.roadnet.model.DataAccessRequest;
import com.roadnet.model.enums.DataRequestStatus;
import com.roadnet.model.enums.DataRequestType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DataAccessRequestRepository extends JpaRepository<DataAccessRequest, Long> {
    List<DataAccessRequest> findByTypeOrderByRequestedAtDesc(DataRequestType type);
    List<DataAccessRequest> findByStatusOrderByRequestedAtDesc(DataRequestStatus status);
    List<DataAccessRequest> findAllByOrderByRequestedAtDesc();
}
