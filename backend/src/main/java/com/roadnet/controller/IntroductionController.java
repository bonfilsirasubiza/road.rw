package com.roadnet.controller;

import com.roadnet.dto.IntroductionResponse;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.IntroductionService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class IntroductionController {

    private final IntroductionService introductionService;

    public IntroductionController(IntroductionService introductionService) {
        this.introductionService = introductionService;
    }

    @GetMapping("/introductions")
    public List<IntroductionResponse> getAllIntroductions() {
        Long userId = CurrentUser.get().getId();
        List<IntroductionResponse> sent = introductionService.getSentRequests(userId);
        List<IntroductionResponse> received = introductionService.getReceivedRequests(userId);
        sent.addAll(received);
        return sent;
    }

    @GetMapping("/introductions/sent")
    public List<IntroductionResponse> getSent() {
        return introductionService.getSentRequests(CurrentUser.get().getId());
    }

    @GetMapping("/introductions/received")
    public List<IntroductionResponse> getReceived() {
        return introductionService.getReceivedRequests(CurrentUser.get().getId());
    }

    @PostMapping("/introductions")
    public IntroductionResponse sendIntroduction(@RequestBody Map<String, Object> body) {
        if (body.get("recipientId") == null) {
            throw new com.roadnet.exception.ApiException("recipientId is required", org.springframework.http.HttpStatus.BAD_REQUEST);
        }
        Long recipientId;
        try {
            recipientId = Long.valueOf(body.get("recipientId").toString());
        } catch (NumberFormatException e) {
            throw new com.roadnet.exception.ApiException("recipientId must be a valid number", org.springframework.http.HttpStatus.BAD_REQUEST);
        }
        String message = (String) body.get("message");
        return introductionService.sendIntroduction(CurrentUser.get().getId(), recipientId, message);
    }

    @GetMapping("/me/intro-usage")
    public Map<String, Object> getIntroUsage() {
        return introductionService.getIntroUsage(CurrentUser.get().getId());
    }

    @PostMapping("/introductions/{id}/accept")
    public IntroductionResponse accept(@PathVariable Long id) {
        return introductionService.acceptIntroduction(CurrentUser.get().getId(), id);
    }

@PostMapping("/introductions/{id}/decline")
    public IntroductionResponse decline(@PathVariable Long id) {
        return introductionService.declineIntroduction(CurrentUser.get().getId(), id);
    }

    @PostMapping("/introductions/{id}/maybe-later")
    public IntroductionResponse maybeLater(@PathVariable Long id) {
        return introductionService.maybeLaterIntroduction(CurrentUser.get().getId(), id);
    }

    @PostMapping("/introductions/{id}/cancel")
    public void cancel(@PathVariable Long id) {
        introductionService.cancelIntroduction(CurrentUser.get().getId(), id);
    }

    @DeleteMapping("/introductions/{id}")
    public IntroductionResponse deleteIntroduction(@PathVariable Long id) {
        return introductionService.deleteIntroduction(CurrentUser.get().getId(), id);
    }
}
