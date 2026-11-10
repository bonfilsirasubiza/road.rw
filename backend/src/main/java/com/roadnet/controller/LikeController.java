package com.roadnet.controller;

import com.roadnet.security.CurrentUser;
import com.roadnet.service.LikeService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/likes")
public class LikeController {

    private final LikeService likeService;

    public LikeController(LikeService likeService) {
        this.likeService = likeService;
    }

    @GetMapping("/status")
    public Map<String, Object> status() {
        return likeService.status(CurrentUser.get().getId());
    }

    @PostMapping("/{likedId}")
    public Map<String, Object> like(@PathVariable Long likedId) {
        return likeService.like(CurrentUser.get().getId(), likedId);
    }
}