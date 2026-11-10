package com.roadnet.service.organization;

import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.model.organization.Organization;
import com.roadnet.model.organization.OrganizationStaffRole;
import com.roadnet.model.organization.StaffRole;
import com.roadnet.model.provider.ProviderProfile;
import com.roadnet.repository.organization.OrganizationRepository;
import com.roadnet.repository.organization.OrganizationStaffRoleRepository;
import com.roadnet.repository.provider.ProviderProfileRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

/**
 * Central RBAC gate shared by every organization aggregation endpoint.
 *
 * Ownership rules:
 *  - the organization owner = full access to the whole roster;
 *  - a MANAGER staff or a staff member with an empty/absent scope = full roster;
 *  - a plain STAFF with a non-empty scope = only the scoped managed profiles.
 *
 * Every scoped staff target profile must itself be part of the roster.
 */
@Component
public class OrganizationAccessHelper {

    private final OrganizationRepository organizationRepository;
    private final ProviderProfileRepository profileRepository;
    private final OrganizationStaffRoleRepository staffRoleRepository;

    public OrganizationAccessHelper(OrganizationRepository organizationRepository,
                                    ProviderProfileRepository profileRepository,
                                    OrganizationStaffRoleRepository staffRoleRepository) {
        this.organizationRepository = organizationRepository;
        this.profileRepository = profileRepository;
        this.staffRoleRepository = staffRoleRepository;
    }

    /**
     * Eligible profile ids for the caller. Empty set = caller may operate on none.
     */
    public Set<Long> accessibleProfileIds(User user) {
        Optional<Organization> orgOpt = organizationRepository.findByOwnerUserId(user.getId());
        if (orgOpt.isPresent()) {
            return allRosterIds(orgOpt.get().getId());
        }
        OrganizationStaffRole role = staffRoleRepository.findByUserIdAndStatus(user.getId(), "ACTIVE")
                .orElse(null);
        if (role == null || role.getOrganizationId() == null) {
            return java.util.Set.of();
        }
        List<Long> scope = role.getScopedProviderIds();
        if (scope == null || scope.isEmpty() || role.getInternalRole() == StaffRole.MANAGER) {
            return allRosterIds(role.getOrganizationId());
        }
        return new HashSet<>(scope);
    }

    public Organization organizationOf(User user) {
        Optional<Organization> owned = organizationRepository.findByOwnerUserId(user.getId());
        if (owned.isPresent()) {
            return owned.get();
        }
        OrganizationStaffRole role = staffRoleRepository.findByUserIdAndStatus(user.getId(), "ACTIVE")
                .orElseThrow(() -> new ApiException("No organization access", HttpStatus.FORBIDDEN));
        return organizationRepository.findById(role.getOrganizationId())
                .orElseThrow(() -> new ApiException("Organization not found", HttpStatus.NOT_FOUND));
    }

    public Organization requireOrganization(User user) {
        return organizationOf(user);
    }

    public void requireProfileAccess(User user, Long profileId) {
        Organization org = organizationOf(user);
        ProviderProfile profile = profileRepository.findById(profileId)
                .orElseThrow(() -> new ApiException("Managed profile not found", HttpStatus.NOT_FOUND));
        if (!org.getId().equals(profile.getOrganizationId())) {
            throw new ApiException("Managed profile is not part of this organization", HttpStatus.FORBIDDEN);
        }
        if (!accessibleProfileIds(user).contains(profileId)) {
            throw new ApiException("This managed profile is outside your assigned scope", HttpStatus.FORBIDDEN);
        }
    }

    /**
     * Full-roster operations (e.g. adding a brand-new managed profile) require the
     * caller to be the owner, a MANAGER, or an unlimited staff member. A plain STAFF
     * with a non-empty scope may not add profiles outside that scope.
     */
    public void requireFullRosterAccess(User user) {
        Organization ownerOrg = organizationRepository.findByOwnerUserId(user.getId()).orElse(null);
        if (ownerOrg != null) {
            return;
        }
        OrganizationStaffRole role = staffRoleRepository.findByUserIdAndStatus(user.getId(), "ACTIVE")
                .orElseThrow(() -> new ApiException("No organization access", HttpStatus.FORBIDDEN));
        if (role.getInternalRole() == StaffRole.MANAGER) {
            return;
        }
        if (role.getScopedProviderIds() == null || role.getScopedProviderIds().isEmpty()) {
            return;
        }
        throw new ApiException("Limited-scope staff cannot add new managed profiles", HttpStatus.FORBIDDEN);
    }

    private Set<Long> allRosterIds(Long organizationId) {
        return new HashSet<>(profileRepository.findByOrganizationId(organizationId).stream()
                .map(ProviderProfile::getId).toList());
    }
}