package com.roadnet.service;

import com.roadnet.dto.UserResponse;
import com.roadnet.model.Language;
import com.roadnet.model.User;
import org.springframework.stereotype.Component;

@Component
public class UserMapper {

    private final AccessFormulaService accessFormula;

    public UserMapper(AccessFormulaService accessFormula) {
        this.accessFormula = accessFormula;
    }

    public UserResponse toResponse(User user) {
        UserResponse response = new UserResponse();
        response.setId(user.getId());
        response.setUsername(user.getUsername());
        response.setEmail(user.getEmail());
        response.setAccountType(user.getAccountType() == null ? null : user.getAccountType().name());
        response.setDisplayName(user.getDisplayName());
        response.setDob(user.getDob() == null ? null : user.getDob().toString());
        response.setGender(user.getGender() == null ? null : user.getGender().name());
        response.setCountry(user.getCountry() == null ? null : user.getCountry().getName());
        response.setCity(user.getCity());
        response.setAddress(user.getAddress());
        response.setLanguages(user.getLanguages() == null ? null
                : user.getLanguages().stream().map(Language::getName).toList());
        response.setMaritalStatus(user.getMaritalStatus() == null ? null : user.getMaritalStatus().name());
        response.setProfession(user.getProfession());
        response.setBio(user.getBio());
        response.setPhoneNumber(user.getPhoneNumber());
        response.setProfileImage(user.getProfileImage());
        response.setBackgroundImage(user.getBackgroundImage());
        response.setVerified(user.isVerified());
        response.setProfileCompleted(user.isProfileCompleted());
        response.setMustChangePassword(user.isMustChangePassword());
        response.setRole(user.getRole() == null ? null : user.getRole().name());
        response.setCreatedAt(user.getCreatedAt());
        response.setBlueTick(accessFormula.isRoadManagerEligible(user));
        // Normalised here so the client never has to know that PREMIUM is a
        // legacy alias for PLATINUM.
        response.setSubscriptionTier(accessFormula.normalize(user.getSubscriptionTier()).name());
        response.setFantasyAdultOptIn(user.isFantasyAdultOptin());
        response.setPhotoHidden(user.isPhotoHidden());
        response.setPhotoHiddenPaid(user.isPhotoHiddenPaid());
        return response;
    }
}
