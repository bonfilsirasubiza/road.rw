package com.roadnet.controller;

import com.roadnet.exception.ApiException;
import com.roadnet.model.GroupChat;
import com.roadnet.model.GroupChatMember;
import com.roadnet.model.GroupChatMessage;
import com.roadnet.model.User;
import com.roadnet.security.CurrentUser;
import com.roadnet.repository.GroupChatMessageRepository;
import com.roadnet.repository.GroupChatMemberRepository;
import com.roadnet.repository.GroupChatRepository;
import com.roadnet.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/group-chats")
public class GroupChatController {

    private final GroupChatRepository groupChatRepository;
    private final GroupChatMemberRepository memberRepository;
    private final GroupChatMessageRepository messageRepository;
    private final UserRepository userRepository;

    public GroupChatController(GroupChatRepository groupChatRepository,
                               GroupChatMemberRepository memberRepository,
                               GroupChatMessageRepository messageRepository,
                               UserRepository userRepository) {
        this.groupChatRepository = groupChatRepository;
        this.memberRepository = memberRepository;
        this.messageRepository = messageRepository;
        this.userRepository = userRepository;
    }

    private Long currentUserId() {
        User me = CurrentUser.get();
        return me == null ? null : me.getId();
    }

    private Long requireUserId() {
        Long uid = currentUserId();
        if (uid == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        return uid;
    }

    /** List all active group chats (communities the user can see). */
    @GetMapping
    public List<Map<String, Object>> list() {
        Long uid = currentUserId();
        List<GroupChat> chats = groupChatRepository.findByActiveTrueOrderByCreatedAtDesc();
        List<Map<String, Object>> out = new ArrayList<>();
        for (GroupChat c : chats) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", c.getId());
            m.put("name", c.getName());
            m.put("description", c.getDescription());
            m.put("city", c.getCity());
            m.put("creatorId", c.getCreatorId());
            m.put("memberCount", memberRepository.countByGroupId(c.getId()));
            m.put("isMember", uid != null && memberRepository.existsByGroupIdAndUserId(c.getId(), uid));
            m.put("createdAt", c.getCreatedAt());
            out.add(m);
        }
        return out;
    }

    /** Create a new group chat (community chat). */
    @PostMapping
    public Map<String, Object> create(@RequestBody Map<String, Object> body) {
        Long uid = requireUserId();
        String name = (String) body.get("name");
        String description = (String) body.get("description");
        String city = (String) body.get("city");
        if (name == null || name.isBlank()) {
            throw new ApiException("Community name is required", HttpStatus.BAD_REQUEST);
        }
        GroupChat chat = new GroupChat();
        chat.setName(name);
        chat.setDescription(description);
        chat.setCreatorId(uid);
        chat.setCity(city);
        chat.setActive(true);
        GroupChat saved = groupChatRepository.save(chat);
        // Creator becomes admin member
        GroupChatMember m = new GroupChatMember();
        m.setGroupId(saved.getId());
        m.setUserId(uid);
        m.setAdmin(true);
        m.setJoinedAt(LocalDateTime.now());
        memberRepository.save(m);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("id", saved.getId());
        out.put("name", saved.getName());
        out.put("description", saved.getDescription());
        out.put("city", saved.getCity());
        out.put("creatorId", saved.getCreatorId());
        out.put("status", "created");
        return out;
    }

    /** Join a group chat. */
    @PostMapping("/{id}/join")
    public Map<String, Object> join(@PathVariable Long id) {
        Long uid = requireUserId();
        GroupChat chat = groupChatRepository.findById(id)
                .orElseThrow(() -> new ApiException("Group chat not found", HttpStatus.NOT_FOUND));
        if (!chat.isActive()) {
            throw new ApiException("This group chat is not active", HttpStatus.CONFLICT);
        }
        if (memberRepository.existsByGroupIdAndUserId(id, uid)) {
            return Map.of("status", "already_member", "groupId", id);
        }
        GroupChatMember m = new GroupChatMember();
        m.setGroupId(id);
        m.setUserId(uid);
        m.setAdmin(false);
        m.setJoinedAt(LocalDateTime.now());
        memberRepository.save(m);
        return Map.of("status", "joined", "groupId", id);
    }

    /** Leave a group chat. */
    @PostMapping("/{id}/leave")
    public Map<String, Object> leave(@PathVariable Long id) {
        Long uid = requireUserId();
        GroupChatMember m = memberRepository.findByGroupIdAndUserId(id, uid);
        if (m != null) {
            memberRepository.delete(m);
        }
        return Map.of("status", "left", "groupId", id);
    }

    /** List members of a group chat. */
    @GetMapping("/{id}/members")
    public List<Map<String, Object>> members(@PathVariable Long id) {
        List<GroupChatMember> members = memberRepository.findByGroupIdOrderByJoinedAtAsc(id);
        List<Map<String, Object>> out = new ArrayList<>();
        for (GroupChatMember m : members) {
            User u = userRepository.findById(m.getUserId()).orElse(null);
            Map<String, Object> om = new LinkedHashMap<>();
            om.put("userId", m.getUserId());
            om.put("displayName", u != null ? u.getDisplayName() : null);
            om.put("profileImage", u != null ? u.getProfileImage() : null);
            om.put("isAdmin", m.isAdmin());
            om.put("joinedAt", m.getJoinedAt());
            out.add(om);
        }
        return out;
    }

    /** List messages in a group chat (most recent first). */
    @GetMapping("/{id}/messages")
    public List<Map<String, Object>> messages(@PathVariable Long id) {
        List<GroupChatMessage> msgs = messageRepository.findByGroupIdAndDeletedFalseOrderByCreatedAtAsc(id);
        List<Map<String, Object>> out = new ArrayList<>();
        for (GroupChatMessage m : msgs) {
            User u = userRepository.findById(m.getSenderId()).orElse(null);
            Map<String, Object> om = new LinkedHashMap<>();
            om.put("id", m.getId());
            om.put("groupId", m.getGroupId());
            om.put("senderId", m.getSenderId());
            om.put("senderName", u != null ? u.getDisplayName() : null);
            om.put("content", m.getContent());
            om.put("messageType", m.getMessageType());
            om.put("createdAt", m.getCreatedAt());
            out.add(om);
        }
        return out;
    }

    /** Send a message to a group chat. */
    @PostMapping("/{id}/messages")
    public Map<String, Object> sendMessage(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        Long uid = requireUserId();
        GroupChat chat = groupChatRepository.findById(id)
                .orElseThrow(() -> new ApiException("Group chat not found", HttpStatus.NOT_FOUND));
        if (!memberRepository.existsByGroupIdAndUserId(id, uid)) {
            throw new ApiException("You are not a member of this group chat", HttpStatus.FORBIDDEN);
        }
        String content = (String) body.get("content");
        if (content == null || content.isBlank()) {
            throw new ApiException("Message content is required", HttpStatus.BAD_REQUEST);
        }
        GroupChatMessage msg = new GroupChatMessage();
        msg.setGroupId(id);
        msg.setSenderId(uid);
        msg.setContent(content);
        msg.setMessageType("text");
        msg.setDeleted(false);
        msg.setCreatedAt(LocalDateTime.now());
        GroupChatMessage saved = messageRepository.save(msg);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("id", saved.getId());
        out.put("groupId", saved.getGroupId());
        out.put("senderId", saved.getSenderId());
        out.put("content", saved.getContent());
        out.put("messageType", saved.getMessageType());
        out.put("createdAt", saved.getCreatedAt());
        return out;
    }
}
