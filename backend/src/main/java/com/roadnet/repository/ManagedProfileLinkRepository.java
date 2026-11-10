package com.roadnet.repository;

import com.roadnet.model.ManagedProfileLink;
import com.roadnet.model.User;
import com.roadnet.model.enums.ManagementStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ManagedProfileLinkRepository extends JpaRepository<ManagedProfileLink, Long> {

    Optional<ManagedProfileLink> findFirstByOwnerAndManagerAndStatusIn(
            User owner, User manager, List<ManagementStatus> statuses);

    List<ManagedProfileLink> findByManagerOrderByRequestedAtDesc(User manager);

    List<ManagedProfileLink> findByOwnerOrderByRequestedAtDesc(User owner);

    List<ManagedProfileLink> findByOwnerAndStatusOrderByRequestedAtDesc(
            User owner, ManagementStatus status);

    List<ManagedProfileLink> findByStatus(ManagementStatus status);
}