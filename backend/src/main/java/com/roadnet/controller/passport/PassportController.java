package com.roadnet.controller.passport;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController("passportMeController")
@RequestMapping("/api/passport")
public class PassportController {
    @GetMapping("/me")
    public ResponseEntity<?> me() {
        return ResponseEntity.ok(Map.of("status", "INACTIVE"));
    }

    @PostMapping("/activate")
    public ResponseEntity<?> activate(@RequestBody Map<String, Object> body) {
        return ResponseEntity.ok(Map.of("status", "ACTIVE", "message", "Passport activated"));
    }
}
