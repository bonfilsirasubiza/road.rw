package com.roadnet.controller;

import com.roadnet.dto.PassportTripRequest;
import com.roadnet.dto.PassportTripResponse;
import com.roadnet.model.User;
import com.roadnet.model.enums.PlatformFeature;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.PassportService;
import com.roadnet.service.PlanAccessService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Road Passport. Gold and above.
 *
 * <p>{@link #status} stays readable for everyone on purpose: it is what the
 * locked screen renders ("add a trip to see your stamps"), so a free member gets
 * a page that explains the upgrade instead of a bare 403. The two mutating
 * routes are gated.
 */
@RestController
@RequestMapping("/api/passport")
public class PassportController {

    private final PassportService passportService;
    private final PlanAccessService planAccessService;

    public PassportController(PassportService passportService,
                              PlanAccessService planAccessService) {
        this.passportService = passportService;
        this.planAccessService = planAccessService;
    }

    @GetMapping
    public Map<String, Object> status() {
        User user = CurrentUser.get();
        Map<String, Object> result = new java.util.LinkedHashMap<>(passportService.status(user.getId()));
        result.put("unlocked", planAccessService.can(user, PlatformFeature.PASSPORT));
        result.put("required", "gold");
        return result;
    }

    @PutMapping
    public PassportTripResponse set(@Valid @RequestBody PassportTripRequest request) {
        User user = CurrentUser.get();
        planAccessService.require(user, PlatformFeature.PASSPORT);
        return passportService.setTrip(user.getId(), request);
    }

    @DeleteMapping
    public Map<String, Object> clear() {
        User user = CurrentUser.get();
        planAccessService.require(user, PlatformFeature.PASSPORT);
        passportService.clear(user.getId());
        return Map.of("cleared", true);
    }
}