package com.roadnet.controller;

import com.roadnet.dto.CompleteProfileRequest;
import com.roadnet.dto.ProfileResponse;
import com.roadnet.dto.UpdatePreferencesRequest;
import com.roadnet.dto.UpdateRequest;
import com.roadnet.dto.UserResponse;
import com.roadnet.model.User;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.ProfileService;
import com.roadnet.service.MessageAllowanceService;
import com.roadnet.service.PlanAccessService;
import com.roadnet.service.UserMapper;
import com.roadnet.service.UserService;
import com.roadnet.service.VerificationGate;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class MeController {

    private final UserMapper userMapper;
    private final ProfileService profileService;
    private final UserService userService;
    private final PlanAccessService planAccessService;
    private final MessageAllowanceService messageAllowanceService;
    private final VerificationGate verificationGate;

    public MeController(UserMapper userMapper, ProfileService profileService, UserService userService,
                         PlanAccessService planAccessService,
                         MessageAllowanceService messageAllowanceService,
                         VerificationGate verificationGate) {
        this.userMapper = userMapper;
        this.profileService = profileService;
        this.userService = userService;
        this.planAccessService = planAccessService;
        this.messageAllowanceService = messageAllowanceService;
        this.verificationGate = verificationGate;
    }

    @GetMapping("/me")
    public UserResponse me() {
        return userMapper.toResponse(CurrentUser.get());
    }

    /**
     * Everything the shell needs in one round trip: who I am, what my plan
     * unlocks, how many messages I have left, and whether an unverified banner
     * should be showing.
     *
     * <p>This is what the client refetches after a successful payment so the
     * locked controls open without a page reload.
     */
    @GetMapping("/me/access")
    public Map<String, Object> access() {
        User me = CurrentUser.get();
        Map<String, Object> result = new LinkedHashMap<>(planAccessService.matrix(me));
        result.put("emailVerified", me.isVerified());
        result.put("verification", verificationGate.state(me));
        result.put("messageQuota", messageAllowanceService.quota(me));
        result.put("walletBalance", me.getWalletBalance());
        result.put("profileCompleted", me.isProfileCompleted());
        return result;
    }

    @PatchMapping("/me")
    public UserResponse updateMe(@Valid @RequestBody UpdateRequest request) {
        User user = CurrentUser.get();
        return userService.updateProfile(user, request);
    }

    @GetMapping("/me/profile")
    public ProfileResponse myProfile() {
        User user = CurrentUser.get();
        return profileService.getProfile(user.getId());
    }

    @PostMapping("/me/profile/complete")
    public ProfileResponse completeProfile(@Valid @RequestBody CompleteProfileRequest request) {
        User user = CurrentUser.get();
        return profileService.completeProfile(user.getId(), request);
    }

    @PatchMapping("/me/preferences")
    public ProfileResponse updatePreferences(@Valid @RequestBody UpdatePreferencesRequest request) {
        User user = CurrentUser.get();
        return profileService.updatePreferences(user.getId(), request);
    }

    @GetMapping("/me/completion-status")
    public Map<String, Object> completionStatus() {
        User user = CurrentUser.get();
        return Map.of("profileCompleted", user.isProfileCompleted());
    }
}
