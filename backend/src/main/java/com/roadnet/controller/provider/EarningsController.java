package com.roadnet.controller.provider;

import com.roadnet.dto.provider.EarningsResponse;
import com.roadnet.dto.provider.PayoutResponse;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.provider.EarningsService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/provider/earnings")
public class EarningsController {

    private final EarningsService earningsService;

    public EarningsController(EarningsService earningsService) {
        this.earningsService = earningsService;
    }

    @GetMapping
    public EarningsResponse summary() {
        return earningsService.summary(CurrentUser.get());
    }

    @PostMapping("/payout")
    public ResponseEntity<PayoutResponse> requestPayout() {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(earningsService.requestPayout(CurrentUser.get()));
    }
}