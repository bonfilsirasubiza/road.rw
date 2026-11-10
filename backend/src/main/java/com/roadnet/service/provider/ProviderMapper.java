package com.roadnet.service.provider;

import com.roadnet.dto.provider.ProviderProfileResponse;
import com.roadnet.model.User;
import com.roadnet.model.provider.ProviderProfile;
import com.roadnet.model.provider.ServiceCategory;
import com.roadnet.repository.UserRepository;
import org.springframework.stereotype.Component;

import java.util.List;

import static com.roadnet.service.provider.CollectionMutator.setCollection;

@Component
public class ProviderMapper {

    private final UserRepository userRepository;
    private final TrustService trustService;

    public ProviderMapper(UserRepository userRepository, TrustService trustService) {
        this.userRepository = userRepository;
        this.trustService = trustService;
    }

    public ProviderProfileResponse toResponse(ProviderProfile profile) {
        ProviderProfileResponse response = new ProviderProfileResponse();
        response.setId(profile.getId());
        response.setUserId(profile.getUserId());
        response.setProviderType(profile.getProviderType() == null ? null : profile.getProviderType().name());
        response.setBusinessName(profile.getBusinessName());
        response.setCountry(profile.getCountry());
        response.setCity(profile.getCity());
        response.setRegion(profile.getRegion());
        response.setLanguages(profile.getLanguages());
        response.setBio(profile.getBio());
        response.setCategoriesOffered(profile.getCategoriesOffered());
        response.setStatus(profile.getStatus() == null ? null : profile.getStatus().name());
        response.setCreatedAt(profile.getCreatedAt() == null ? null : profile.getCreatedAt().toString());

        userRepository.findById(profile.getUserId())
                .ifPresent(u -> response.setDisplayName(u.getDisplayName()));

        TrustService.TrustResult trust = trustService.evaluate(profile.getUserId());
        response.setTrustScore(trust.score());
        response.setVerified(trust.verified());
        TrustService.Completeness c = trustService.fullCompleteness(profile.getUserId());
        response.setCompleteness(c.score());
        response.setCompletenessItems(c.items());

        return response;
    }

    public void applyOnboarding(ProviderProfile profile, com.roadnet.dto.provider.OnboardingRequest request, User user) {
        if (request.getProviderType() == null) {
            throw new com.roadnet.exception.ApiException("providerType is required", org.springframework.http.HttpStatus.BAD_REQUEST);
        }
        if (request.getBusinessName() == null || request.getBusinessName().isBlank()) {
            throw new com.roadnet.exception.ApiException("businessName is required", org.springframework.http.HttpStatus.BAD_REQUEST);
        }
        profile.setProviderType(request.getProviderType());
        profile.setBusinessName(request.getBusinessName());
        profile.setCountry(request.getCountry());
        profile.setCity(request.getCity());
        profile.setRegion(request.getRegion());
        setCollection(profile.getLanguages(), request.getLanguages());
        profile.setBio(request.getBio());
        List<ServiceCategory> categories = request.getCategoriesOffered();
        if (categories == null || categories.isEmpty()) {
            throw new com.roadnet.exception.ApiException(
                    "At least one category must be selected", org.springframework.http.HttpStatus.BAD_REQUEST);
        }
        setCollection(profile.getCategoriesOffered(), categories);
    }
}