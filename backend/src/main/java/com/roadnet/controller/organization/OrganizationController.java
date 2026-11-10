package com.roadnet.controller.organization;

import com.roadnet.dto.organization.ManagedProfileCreateRequest;
import com.roadnet.dto.organization.ManagedProfileResponse;
import com.roadnet.dto.organization.OrganizationIdentityVerificationRequest;
import com.roadnet.dto.organization.OrganizationOnboardingRequest;
import com.roadnet.dto.organization.OrganizationProfileResponse;
import com.roadnet.dto.organization.OrganizationVerificationRequest;
import com.roadnet.dto.organization.OrganizationVerificationStatusResponse;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.organization.OrganizationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/organization")
public class OrganizationController {

    private final OrganizationService organizationService;

    public OrganizationController(OrganizationService organizationService) {
        this.organizationService = organizationService;
    }

    @PostMapping("/onboarding")
    public ResponseEntity<OrganizationProfileResponse> onboard(@Valid @RequestBody OrganizationOnboardingRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(organizationService.onboard(CurrentUser.get(), request));
    }

    @GetMapping("/profile/me")
    public OrganizationProfileResponse profile() {
        return organizationService.getMyProfile(CurrentUser.get());
    }

    @PutMapping("/profile/me")
    public OrganizationProfileResponse updateProfile(@Valid @RequestBody OrganizationOnboardingRequest request) {
        return organizationService.updateMyProfile(CurrentUser.get(), request);
    }

    @PostMapping("/verification")
    public OrganizationVerificationStatusResponse submitVerification(@Valid @RequestBody OrganizationVerificationRequest request) {
        return organizationService.submitVerification(CurrentUser.get(), request);
    }

    @PutMapping("/verification/phone")
    public OrganizationVerificationStatusResponse verifyPhone() {
        return organizationService.markPhoneVerified(CurrentUser.get());
    }

    @PutMapping("/verification/email")
    public OrganizationVerificationStatusResponse verifyEmail() {
        return organizationService.markEmailVerified(CurrentUser.get());
    }

    @PutMapping("/verification/identity")
    public OrganizationVerificationStatusResponse verifyIdentity(@RequestBody(required = false) OrganizationIdentityVerificationRequest request) {
        return organizationService.submitIdentity(CurrentUser.get(),
                request == null ? null : request.getBusinessDocUrl(),
                request == null ? null : request.getOwnerIdDocUrl());
    }

    @GetMapping("/verification/status")
    public OrganizationVerificationStatusResponse verificationStatus() {
        return organizationService.verificationStatus(CurrentUser.get());
    }

    @PostMapping("/managed-profiles")
    public ResponseEntity<ManagedProfileResponse> addManagedProfile(@Valid @RequestBody ManagedProfileCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(organizationService.addManagedProfile(CurrentUser.get(), request));
    }

    @GetMapping("/managed-profiles")
    public List<ManagedProfileResponse> listManagedProfiles() {
        return organizationService.listManagedProfiles(CurrentUser.get());
    }

    @GetMapping("/managed-profiles/{id}")
    public ManagedProfileResponse getManagedProfile(@PathVariable Long id) {
        return organizationService.getManagedProfile(CurrentUser.get(), id);
    }

    @PutMapping("/managed-profiles/{id}/suspend")
    public ManagedProfileResponse suspend(@PathVariable Long id) {
        return organizationService.suspendManagedProfile(CurrentUser.get(), id);
    }

    @PutMapping("/managed-profiles/{id}/reactivate")
    public ManagedProfileResponse reactivate(@PathVariable Long id) {
        return organizationService.reactivateManagedProfile(CurrentUser.get(), id);
    }

    @PutMapping("/managed-profiles/{id}/reassign")
    public ManagedProfileResponse reassign(@PathVariable Long id, @RequestParam Long staffUserId) {
        return organizationService.reassignManagedProfile(CurrentUser.get(), id, staffUserId);
    }

    @DeleteMapping("/managed-profiles/{id}")
    public void deleteManagedProfile(@PathVariable Long id) {
        organizationService.deleteManagedProfile(CurrentUser.get(), id);
    }
}