package com.roadnet.controller;

import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.repository.UserRepository;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.PhotoPrivacyService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/privacy")
public class PrivacyController {

    private final UserRepository userRepository;
    private final PhotoPrivacyService photoPrivacyService;

    public PrivacyController(UserRepository userRepository, PhotoPrivacyService photoPrivacyService) {
        this.userRepository = userRepository;
        this.photoPrivacyService = photoPrivacyService;
    }

    @GetMapping
    public Map<String, Object> getSettings() {
        User me = CurrentUser.get();
        Map<String, Object> result = new HashMap<>();
        result.put("discoverable", me.isDiscoverable());
        result.put("showProfileInDiscover", me.isShowProfileInDiscover());
        result.put("allowIntroductions", me.isAllowIntroductions());
        return result;
    }

    @PutMapping
    public Map<String, Object> updateSettings(@RequestBody Map<String, Object> body) {
        User me = CurrentUser.get();
        if (body.containsKey("discoverable")) {
            me.setDiscoverable(asBoolean(body.get("discoverable")));
        }
        if (body.containsKey("showProfileInDiscover")) {
            me.setShowProfileInDiscover(asBoolean(body.get("showProfileInDiscover")));
        }
        if (body.containsKey("allowIntroductions")) {
            me.setAllowIntroductions(asBoolean(body.get("allowIntroductions")));
        }
        userRepository.save(me);
        Map<String, Object> result = new HashMap<>();
        result.put("discoverable", me.isDiscoverable());
        result.put("showProfileInDiscover", me.isShowProfileInDiscover());
        result.put("allowIntroductions", me.isAllowIntroductions());
        return result;
    }

    @GetMapping("/photo")
    public Map<String, Object> photoPrivacy() {
        return photoPrivacyService.status(CurrentUser.get().getId());
    }

    @PostMapping("/photo/pay-with-wallet")
    public Map<String, Object> payForPhotoPrivacy() {
        return photoPrivacyService.payWithWallet(CurrentUser.get().getId());
    }

    @PutMapping("/photo")
    public Map<String, Object> setPhotoPrivacy(@RequestBody Map<String, Object> body) {
        boolean hidden = asBoolean(body.get("hidden"));
        return photoPrivacyService.setHidden(CurrentUser.get().getId(), hidden);
    }

    private boolean asBoolean(Object value) {
        if (value instanceof Boolean b) {
            return b;
        }
        if (value instanceof String s) {
            return Boolean.parseBoolean(s);
        }
        throw new ApiException("Invalid boolean value", HttpStatus.BAD_REQUEST);
    }
}
