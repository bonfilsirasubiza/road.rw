package com.roadnet.controller;

import com.roadnet.dto.IntroductionResponse;
import com.roadnet.model.User;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.FriendService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/**
 * The "Add New Friends" API.
 *
 * <p>Backs the button in the chat header: it lists the people a member already
 * knows, lets them request a chat with anyone not yet connected, and exposes the
 * explicit pending state ("waiting for that person to confirm") until the other
 * person accepts.
 */
@RestController
@RequestMapping("/api/friends")
public class FriendController {

    private final FriendService friendService;

    public FriendController(FriendService friendService) {
        this.friendService = friendService;
    }

    /**
     * Everything the modal needs in one call: confirmed friends, people who can
     * still be added, incoming requests awaiting a response, and outgoing
     * requests still waiting.
     */
    @GetMapping("/overview")
    public ResponseEntity<Map<String, Object>> overview() {
        return ResponseEntity.ok(friendService.getFriendsOverview(currentUserId()));
    }

    /**
     * The "Add friends" directory: every member who can be found, paginated and
     * searchable by name, username, or city.
     *
     * <p>Unlike {@code /overview}, whose "available" list only covers people the
     * member has already been introduced to, this lists the whole community. Each
     * row is pre-labelled with the member's current relationship, so the modal can
     * show "Already friends", "Request sent", or "Add" without a second lookup.
     */
    @GetMapping("/directory")
    public ResponseEntity<Map<String, Object>> directory(@RequestParam(required = false) String q,
                                                         @RequestParam(required = false) String city,
                                                         @RequestParam(defaultValue = "0") int page,
                                                         @RequestParam(defaultValue = "24") int size) {
        return ResponseEntity.ok(friendService.getFriendDirectory(currentUserId(), q, city, page, size));
    }

    @GetMapping("/requests/sent")
    public ResponseEntity<List<IntroductionResponse>> sent() {
        return ResponseEntity.ok(friendService.getSentFriendRequests(currentUserId()));
    }

    @GetMapping("/requests/received")
    public ResponseEntity<List<IntroductionResponse>> received() {
        return ResponseEntity.ok(friendService.getReceivedFriendRequests(currentUserId()));
    }

    @PostMapping("/requests")
    public ResponseEntity<IntroductionResponse> send(@RequestBody Map<String, Object> body) {
        Long recipientId = parseId(body.get("userId"));
        if (recipientId == null) {
            throw new com.roadnet.exception.ApiException("userId is required", HttpStatus.BAD_REQUEST);
        }
        String message = body.get("message") == null ? null : body.get("message").toString();
        return ResponseEntity.ok(friendService.sendFriendRequest(currentUserId(), recipientId, message));
    }

    @PostMapping("/requests/{id}/accept")
    public ResponseEntity<IntroductionResponse> accept(@PathVariable Long id) {
        return ResponseEntity.ok(friendService.acceptFriendRequest(currentUserId(), id));
    }

    @PostMapping("/requests/{id}/decline")
    public ResponseEntity<IntroductionResponse> decline(@PathVariable Long id) {
        return ResponseEntity.ok(friendService.declineFriendRequest(currentUserId(), id));
    }

    @PostMapping("/requests/{id}/cancel")
    public ResponseEntity<IntroductionResponse> cancel(@PathVariable Long id) {
        return ResponseEntity.ok(friendService.cancelFriendRequest(currentUserId(), id));
    }

    private Long parseId(Object value) {
        if (value == null) {
            return null;
        }
        try {
            return Long.valueOf(value.toString());
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private Long currentUserId() {
        User me = CurrentUser.get();
        if (me == null) {
            throw new com.roadnet.exception.ApiException("Not authenticated", HttpStatus.UNAUTHORIZED);
        }
        return me.getId();
    }
}
