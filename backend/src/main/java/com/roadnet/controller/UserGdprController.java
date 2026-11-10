package com.roadnet.controller;

import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.GdprService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/privacy")
public class UserGdprController {

    private final GdprService gdprService;

    public UserGdprController(GdprService gdprService) {
        this.gdprService = gdprService;
    }

    @GetMapping("/export")
    public ResponseEntity<Map<String, Object>> exportMyData() {
        return ResponseEntity.ok(gdprService.exportUserData(requireUser().getId()));
    }

    @PostMapping("/erase")
    public ResponseEntity<Map<String, Object>> eraseMyAccount() {
        return ResponseEntity.ok(gdprService.eraseAccount(requireUser().getId()));
    }

    private User requireUser() {
        User user = CurrentUser.get();
        if (user == null) {
            throw new ApiException("Not authenticated", HttpStatus.UNAUTHORIZED);
        }
        return user;
    }
}