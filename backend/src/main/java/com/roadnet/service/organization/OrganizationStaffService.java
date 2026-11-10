package com.roadnet.service.organization;

import com.roadnet.dto.organization.StaffInviteRequest;
import com.roadnet.dto.organization.StaffMemberResponse;
import com.roadnet.dto.organization.StaffScopeUpdateRequest;
import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.model.enums.Gender;
import com.roadnet.model.enums.MaritalStatus;
import com.roadnet.model.organization.Organization;
import com.roadnet.model.organization.OrganizationStaffRole;
import com.roadnet.model.organization.StaffRole;
import com.roadnet.model.provider.ProviderProfile;
import com.roadnet.repository.UserRepository;
import com.roadnet.repository.organization.OrganizationStaffRoleRepository;
import com.roadnet.repository.provider.ProviderProfileRepository;
import com.roadnet.service.provider.CollectionMutator;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Service
public class OrganizationStaffService {

    private final com.roadnet.repository.organization.OrganizationRepository organizationRepository;
    private final OrganizationStaffRoleRepository staffRoleRepository;
    private final ProviderProfileRepository profileRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public OrganizationStaffService(com.roadnet.repository.organization.OrganizationRepository organizationRepository,
                                    OrganizationStaffRoleRepository staffRoleRepository,
                                    ProviderProfileRepository profileRepository,
                                    UserRepository userRepository,
                                    PasswordEncoder passwordEncoder) {
        this.organizationRepository = organizationRepository;
        this.staffRoleRepository = staffRoleRepository;
        this.profileRepository = profileRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public StaffMemberResponse invite(User owner, StaffInviteRequest request) {
        Organization org = organizationRepository.findByOwnerUserId(owner.getId())
                .orElseThrow(() -> new ApiException("Organization not found", HttpStatus.NOT_FOUND));
        if (request.getEmail() == null || request.getEmail().isBlank()) {
            throw new ApiException("An email for the staff member is required", HttpStatus.BAD_REQUEST);
        }
        User staffUser = userRepository.findByEmail(request.getEmail()).orElseGet(() -> {
            User u = new User();
            u.setEmail(request.getEmail());
            u.setUsername(User.usernameFromEmail(request.getEmail()));
            u.setPasswordHash(request.getPassword() != null && !request.getPassword().isBlank()
                    ? passwordEncoder.encode(request.getPassword()) : "NO_LOGIN-STAFF");
            u.setDisplayName(request.getDisplayName() == null || request.getDisplayName().isBlank()
                    ? request.getEmail() : request.getDisplayName());
            u.setDob(LocalDate.of(1990, 1, 1));
            u.setGender(Gender.UNDISCLOSED);
            u.setMaritalStatus(MaritalStatus.UNDISCLOSED);
            return userRepository.save(u);
        });
        staffRoleRepository.findByOrganizationIdAndUserId(org.getId(), staffUser.getId())
                .ifPresent(role -> {
                    throw new ApiException("User is already a staff member", HttpStatus.CONFLICT);
                });
        StaffRole role = parseRole(request.getInternalRole());
        OrganizationStaffRole staffRole = new OrganizationStaffRole();
        staffRole.setOrganizationId(org.getId());
        staffRole.setUserId(staffUser.getId());
        staffRole.setInternalRole(role);
        staffRole.setStatus("ACTIVE");
        if (request.getScopedProviderIds() != null && !request.getScopedProviderIds().isEmpty()) {
            validateScope(org, request.getScopedProviderIds());
            staffRole.getScopedProviderIds().addAll(request.getScopedProviderIds());
        }
        return toResponse(staffRoleRepository.save(staffRole));
    }

    @Transactional(readOnly = true)
    public List<StaffMemberResponse> list(User owner) {
        Organization org = organizationRepository.findByOwnerUserId(owner.getId())
                .orElseThrow(() -> new ApiException("Organization not found", HttpStatus.NOT_FOUND));
        return staffRoleRepository.findByOrganizationId(org.getId()).stream()
                .map(r -> toResponse(r))
                .toList();
    }

    @Transactional
    public StaffMemberResponse updateScope(User owner, Long roleId, StaffScopeUpdateRequest request) {
        Organization org = organizationRepository.findByOwnerUserId(owner.getId())
                .orElseThrow(() -> new ApiException("Organization not found", HttpStatus.NOT_FOUND));
        OrganizationStaffRole role = requireRoleIn(org, roleId);
        if (request.getScopedProviderIds() == null || request.getScopedProviderIds().isEmpty()) {
            role.getScopedProviderIds().clear();
        } else {
            validateScope(org, request.getScopedProviderIds());
            CollectionMutator.setCollection(role.getScopedProviderIds(), request.getScopedProviderIds());
        }
        return toResponse(staffRoleRepository.save(role));
    }

    @Transactional
    public StaffMemberResponse changeRole(User owner, Long roleId, String newRole) {
        Organization org = organizationRepository.findByOwnerUserId(owner.getId())
                .orElseThrow(() -> new ApiException("Organization not found", HttpStatus.NOT_FOUND));
        OrganizationStaffRole role = requireRoleIn(org, roleId);
        role.setInternalRole(parseRole(newRole));
        return toResponse(staffRoleRepository.save(role));
    }

    @Transactional
    public void remove(User owner, Long roleId) {
        Organization org = organizationRepository.findByOwnerUserId(owner.getId())
                .orElseThrow(() -> new ApiException("Organization not found", HttpStatus.NOT_FOUND));
        OrganizationStaffRole role = requireRoleIn(org, roleId);
        staffRoleRepository.delete(role);
    }

    private OrganizationStaffRole requireRoleIn(Organization org, Long roleId) {
        OrganizationStaffRole role = staffRoleRepository.findById(roleId)
                .orElseThrow(() -> new ApiException("Staff role not found", HttpStatus.NOT_FOUND));
        if (!org.getId().equals(role.getOrganizationId())) {
            throw new ApiException("Staff member does not belong to this organization", HttpStatus.FORBIDDEN);
        }
        return role;
    }

    private void validateScope(Organization org, List<Long> ids) {
        List<ProviderProfile> roster = profileRepository.findByOrganizationId(org.getId());
        for (Long id : ids) {
            boolean found = roster.stream().anyMatch(p -> p.getId().equals(id));
            if (!found) {
                throw new ApiException("Scoped profile " + id + " is not part of this organization", HttpStatus.BAD_REQUEST);
            }
        }
    }

    private StaffRole parseRole(String raw) {
        try {
            return raw == null || raw.isBlank() ? StaffRole.STAFF : StaffRole.valueOf(raw.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new ApiException("Invalid staff role (use MANAGER or STAFF)", HttpStatus.BAD_REQUEST);
        }
    }

    private StaffMemberResponse toResponse(OrganizationStaffRole role) {
        StaffMemberResponse response = new StaffMemberResponse();
        response.setRoleId(role.getId());
        response.setUserId(role.getUserId());
        response.setInternalRole(role.getInternalRole() == null ? null : role.getInternalRole().name());
        response.setStatus(role.getStatus());
        List<Long> scope = role.getScopedProviderIds() == null ? new ArrayList<>() : role.getScopedProviderIds();
        response.setScopedProviderIds(scope);
        response.setScopedProfileCount(scope.size());
        List<String> names = new ArrayList<>();
        for (Long pid : scope) {
            profileRepository.findById(pid).ifPresent(p -> {
                String n = userRepository.findById(p.getUserId()).map(User::getDisplayName).orElse(null);
                names.add(n != null ? n : p.getBusinessName());
            });
        }
        response.setAssignedProfileNames(names);
        userRepository.findById(role.getUserId()).ifPresent(u -> {
            response.setEmail(u.getEmail());
            response.setDisplayName(u.getDisplayName());
        });
        return response;
    }
}