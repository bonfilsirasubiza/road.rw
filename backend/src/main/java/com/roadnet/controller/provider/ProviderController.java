package com.roadnet.controller.provider;

import com.roadnet.dto.provider.IdentityVerificationRequest;
import com.roadnet.dto.provider.OnboardingRequest;
import com.roadnet.dto.provider.ProviderProfileResponse;
import com.roadnet.dto.provider.VerificationRequest;
import com.roadnet.dto.provider.VerificationStatusResponse;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.provider.ProviderService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/provider")
public class ProviderController {

    private final ProviderService providerService;

    public ProviderController(ProviderService providerService) {
        this.providerService = providerService;
    }

    @PostMapping("/onboarding")
    public ResponseEntity<ProviderProfileResponse> onboard(@Valid @RequestBody OnboardingRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(providerService.onboard(CurrentUser.get(), request));
    }

    @GetMapping("/profile/me")
    public ProviderProfileResponse profile() {
        return providerService.getMyProfile(CurrentUser.get());
    }

    @PutMapping("/profile/me")
    public ProviderProfileResponse updateProfile(@Valid @RequestBody OnboardingRequest request) {
        return providerService.updateMyProfile(CurrentUser.get(), request);
    }

    @PostMapping("/verification")
    public VerificationStatusResponse submitVerification(@Valid @RequestBody VerificationRequest request) {
        return providerService.submitVerification(CurrentUser.get(), request);
    }

    @PutMapping("/verification/phone")
    public VerificationStatusResponse verifyPhone() {
        return providerService.markPhoneVerified(CurrentUser.get());
    }

    @PutMapping("/verification/email")
    public VerificationStatusResponse verifyEmail() {
        return providerService.markEmailVerified(CurrentUser.get());
    }

    @PutMapping("/verification/identity")
    public VerificationStatusResponse verifyIdentity(@RequestBody(required = false) IdentityVerificationRequest request) {
        return providerService.submitIdentity(CurrentUser.get(),
                request == null ? null : request.getDocumentUrl());
    }

    @GetMapping("/verification/status")
    public VerificationStatusResponse verificationStatus() {
        return providerService.getVerificationStatus(CurrentUser.get());
    }
}