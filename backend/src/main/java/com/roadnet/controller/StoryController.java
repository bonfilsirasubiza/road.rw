package com.roadnet.controller;

import com.roadnet.model.User;
import com.roadnet.model.enums.StoryMediaType;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.StoryService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/** Ephemeral member stories: publish, view the live carousel, extend, delete. */
@RestController
@RequestMapping("/api/stories")
public class StoryController {

    private final StoryService stories;

    public StoryController(StoryService stories) {
        this.stories = stories;
    }

    private Long uid() {
        User u = CurrentUser.get();
        return u == null ? null : u.getId();
    }

    @PostMapping
    public Map<String, Object> publish(@RequestBody PublishBody body) {
        StoryMediaType type;
        try {
            type = body.mediaType() == null ? StoryMediaType.IMAGE : StoryMediaType.valueOf(body.mediaType());
        } catch (IllegalArgumentException ex) {
            type = StoryMediaType.IMAGE;
        }
        int days = body.durationDays() == null ? 1 : Math.max(1, body.durationDays());
        return stories.create(uid(), body.mediaUrl(), type, body.caption(), body.musicTrack(),
                days, body.visibility());
    }

    @GetMapping
    public List<Map<String, Object>> active() {
        return stories.active(uid());
    }

    @GetMapping("/mine")
    public ResponseEntity<Map<String, Object>> mine() {
        Map<String, Object> story = stories.myStory(uid());
        return story == null ? ResponseEntity.noContent().build() : ResponseEntity.ok(story);
    }

    /** Extends a story past its natural 24h expiry; 402 for a non-paid member. */
    @PutMapping("/{id}/extend")
    public Map<String, Object> extend(@PathVariable Long id) {
        return stories.extend(id, uid());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, Object>> delete(@PathVariable Long id) {
        stories.delete(id, uid());
        return ResponseEntity.noContent().build();
    }

    /** Mark a story as viewed by the current user. */
    @PostMapping("/{id}/view")
    public Map<String, Object> view(@PathVariable Long id) {
        return stories.markViewed(id, uid());
    }

    /** Toggle/update reaction on a story (same emoji removes it). */
    @PostMapping("/{id}/reactions")
    public Map<String, Object> react(@PathVariable Long id, @RequestBody ReactionBody body) {
        return stories.react(id, uid(), body == null ? null : body.emoji());
    }

    @DeleteMapping("/{id}/reactions")
    public ResponseEntity<Void> removeReaction(@PathVariable Long id) {
        stories.removeReaction(id, uid());
        return ResponseEntity.noContent().build();
    }

    public record PublishBody(String mediaUrl, String mediaType, String caption, String musicTrack,
                              Integer durationDays, String visibility) {
    }

    public record ReactionBody(String emoji) {
    }
}

