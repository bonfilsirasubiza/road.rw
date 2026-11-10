package com.roadnet.repository;

import com.roadnet.model.ManagedProfileLink;
import com.roadnet.model.ManagementPermission;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ManagementPermissionRepository extends JpaRepository<ManagementPermission, Long> {

    List<ManagementPermission> findByManagedProfileLinkAndRevokedAtIsNull(ManagedProfileLink link);

    List<ManagementPermission> findByManagedProfileLink(ManagedProfileLink link);
}