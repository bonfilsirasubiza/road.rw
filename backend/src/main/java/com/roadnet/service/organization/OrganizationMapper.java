package com.roadnet.service.organization;

import com.roadnet.dto.organization.OrganizationOnboardingRequest;
import com.roadnet.dto.organization.OrganizationProfileResponse;
import com.roadnet.model.organization.Organization;
import com.roadnet.model.organization.OrganizationStatus;
import com.roadnet.model.provider.ServiceCategory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.util.List;

import static com.roadnet.service.provider.CollectionMutator.setCollection;

@Component
public class OrganizationMapper {

    public OrganizationProfileResponse toResponse(Organization org, long managedProfileCount, boolean verified) {
        OrganizationProfileResponse response = new OrganizationProfileResponse();
        response.setId(org.getId());
        response.setOwnerUserId(org.getOwnerUserId());
        response.setBusinessName(org.getBusinessName());
        response.setBusinessType(org.getBusinessType());
        response.setCountryOfRegistration(org.getCountryOfRegistration());
        response.setDescription(org.getDescription());
        response.setLogoUrl(org.getLogoUrl());
        response.setLanguagesSupported(org.getLanguagesSupported());
        response.setCategoriesOffered(org.getCategoriesOffered());
        response.setStatus(org.getStatus() == null ? null : org.getStatus().name());
        response.setCreatedAt(org.getCreatedAt() == null ? null : org.getCreatedAt().toString());
        response.setManagedProfileCount(managedProfileCount);
        response.setVerified(verified);
        return response;
    }

    public void apply(Organization org, OrganizationOnboardingRequest request) {
        org.setBusinessName(request.getBusinessName());
        org.setBusinessType(request.getBusinessType());
        org.setCountryOfRegistration(request.getCountryOfRegistration());
        org.setDescription(request.getDescription());
        org.setLogoUrl(request.getLogoUrl());
        setCollection(org.getLanguagesSupported(), request.getLanguagesSupported());
        List<ServiceCategory> categories = request.getCategoriesOffered();
        if (categories == null || categories.isEmpty()) {
            throw new com.roadnet.exception.ApiException(
                    "At least one category must be selected", HttpStatus.BAD_REQUEST);
        }
        setCollection(org.getCategoriesOffered(), categories);
    }
}