package com.roadnet.repository;

import com.roadnet.model.ManagedProfileLink;
import com.roadnet.model.ManagementActivityLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface ManagementActivityLogRepository extends JpaRepository<ManagementActivityLog, Long> {

    List<ManagementActivityLog> findByManagedProfileLinkOrderByTimestampDesc(ManagedProfileLink link);

    List<ManagementActivityLog> findByManagedProfileLinkInOrderByTimestampDesc(
            Collection<ManagedProfileLink> links);
}