package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.ContentPost;
import com.roadnet.model.ContentPostVersion;
import com.roadnet.model.MediaAsset;
import com.roadnet.model.enums.ContentPostStatus;
import com.roadnet.model.enums.ContentPostType;
import com.roadnet.repository.ContentPostRepository;
import com.roadnet.repository.ContentPostVersionRepository;
import com.roadnet.repository.MediaAssetRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class ContentService {

    private static final Logger log = LoggerFactory.getLogger(ContentService.class);

    private final ContentPostRepository contentPostRepository;
    private final ContentPostVersionRepository versionRepository;
    private final MediaAssetRepository mediaAssetRepository;
    private final AuditService auditService;

    public ContentService(ContentPostRepository contentPostRepository,
                          ContentPostVersionRepository versionRepository,
                          MediaAssetRepository mediaAssetRepository,
                          AuditService auditService) {
        this.contentPostRepository = contentPostRepository;
        this.versionRepository = versionRepository;
        this.mediaAssetRepository = mediaAssetRepository;
        this.auditService = auditService;
    }

    public Page<Map<String, Object>> listPosts(String type, int page, int size) {
        ContentPostType typeEnum = type == null || type.isBlank() ? null : parseType(type);
        Page<ContentPost> result = contentPostRepository.findFiltered(typeEnum, PageRequest.of(page, size));
        return result.map(this::mapPost);
    }

    @Transactional
    public Map<String, Object> createPost(Map<String, Object> body, Long adminId, String ip) {
        ContentPost post = new ContentPost();
        post.setType(parseType(body.get("type")));
        post.setTitle((String) body.get("title"));
        post.setBody((String) body.get("body"));
        post.setAuthorAdminId(adminId);
        post.setStatus(ContentPostStatus.DRAFT);
        post.setDisplayOrder(intValue(body.get("displayOrder"), 0));
        post.setHidden(boolValue(body.get("hidden"), false));
        post.setSlug(trimToNull((String) body.get("slug")));
        post.setUpdatedAt(LocalDateTime.now());
        post.setUpdatedByAdminId(adminId);
        contentPostRepository.save(post);

        auditService.record(adminId, "CONTENT_POST_CREATED", "ContentPost", String.valueOf(post.getId()),
                null, mapPost(post), ip);

        return mapPost(post);
    }

    @Transactional
    public Map<String, Object> updatePost(Long id, Map<String, Object> body, Long adminId, String ip) {
        ContentPost post = contentPostRepository.findById(id)
                .orElseThrow(() -> new ApiException("Content post not found", HttpStatus.NOT_FOUND));

        Map<String, Object> before = mapPost(post);
        // Snapshot before mutating: the snapshot is the undo target, so it has to
        // capture the pre-edit state, not the result.
        snapshot(post, adminId);
        if (body.containsKey("title")) post.setTitle((String) body.get("title"));
        if (body.containsKey("body")) post.setBody((String) body.get("body"));
        if (body.containsKey("type")) post.setType(parseType(body.get("type")));
        if (body.containsKey("displayOrder")) post.setDisplayOrder(intValue(body.get("displayOrder"), 0));
        if (body.containsKey("hidden")) post.setHidden(boolValue(body.get("hidden"), post.isHidden()));
        if (body.containsKey("slug")) post.setSlug(trimToNull((String) body.get("slug")));
        post.setUpdatedAt(LocalDateTime.now());
        post.setUpdatedByAdminId(adminId);
        contentPostRepository.save(post);

        auditService.record(adminId, "CONTENT_POST_UPDATED", "ContentPost", String.valueOf(id),
                before, mapPost(post), ip);

        return mapPost(post);
    }

    @Transactional
    public void deletePost(Long id, Long adminId, String ip) {
        ContentPost post = contentPostRepository.findById(id)
                .orElseThrow(() -> new ApiException("Content post not found", HttpStatus.NOT_FOUND));

        auditService.record(adminId, "CONTENT_POST_DELETED", "ContentPost", String.valueOf(id),
                mapPost(post), null, ip);

        contentPostRepository.delete(post);
        // The FK cascades, but clearing explicitly keeps the intent visible and
        // does not depend on the database constraint being present.
        versionRepository.deleteByPostId(id);
    }

    @Transactional
    public Map<String, Object> publishPost(Long id, Long adminId, String ip) {
        ContentPost post = contentPostRepository.findById(id)
                .orElseThrow(() -> new ApiException("Content post not found", HttpStatus.NOT_FOUND));

        Map<String, Object> before = mapPost(post);
        post.setStatus(ContentPostStatus.PUBLISHED);
        post.setPublishedAt(LocalDateTime.now());
        contentPostRepository.save(post);

        auditService.record(adminId, "CONTENT_POST_PUBLISHED", "ContentPost", String.valueOf(id),
                before, mapPost(post), ip);

        return mapPost(post);
    }

    @Transactional
    public Map<String, Object> unpublishPost(Long id, Long adminId, String ip) {
        ContentPost post = contentPostRepository.findById(id)
                .orElseThrow(() -> new ApiException("Content post not found", HttpStatus.NOT_FOUND));

        Map<String, Object> before = mapPost(post);
        post.setStatus(ContentPostStatus.DRAFT);
        post.setPublishedAt(null);
        contentPostRepository.save(post);

        auditService.record(adminId, "CONTENT_POST_UNPUBLISHED", "ContentPost", String.valueOf(id),
                before, mapPost(post), ip);

        return mapPost(post);
    }

    // ------------------------------------------------------------------ ordering

    /** Curated order including hidden posts, for the admin ordering screen. */
    public List<Map<String, Object>> listForOrdering(String type) {
        return mapPosts(contentPostRepository.findByTypeOrderByDisplayOrderAscIdAsc(parseType(type)));
    }

    /**
     * Curated order for a type. Accepts the full ordered id list so the client can
     * drag-and-drop and send the result in one request — sending pairwise moves
     * instead would make the final order depend on the order the moves arrived in.
     */
    @Transactional
    public List<Map<String, Object>> reorder(String type, List<Long> orderedIds, Long adminId, String ip) {
        ContentPostType typeEnum = parseType(type);
        List<ContentPost> posts = contentPostRepository.findByTypeOrderByDisplayOrderAscIdAsc(typeEnum);
        Map<Long, ContentPost> byId = new HashMap<>();
        for (ContentPost p : posts) {
            byId.put(p.getId(), p);
        }

        int position = 0;
        for (Long id : orderedIds == null ? List.<Long>of() : orderedIds) {
            ContentPost post = byId.remove(id);
            if (post == null) {
                // An id from another type must not silently shift this type's order.
                throw new ApiException("Content post " + id + " is not part of " + typeEnum, HttpStatus.BAD_REQUEST);
            }
            post.setDisplayOrder(position++);
            post.setUpdatedAt(LocalDateTime.now());
            post.setUpdatedByAdminId(adminId);
        }
        // Anything the caller omitted keeps a stable position after the listed ones
        // instead of collapsing onto a duplicate displayOrder.
        for (ContentPost leftover : byId.values()) {
            leftover.setDisplayOrder(position++);
            leftover.setUpdatedAt(LocalDateTime.now());
        }
        contentPostRepository.saveAll(posts);

        auditService.record(adminId, "CONTENT_REORDERED", "ContentPost", typeEnum.name(), null,
                Map.of("orderedIds", String.valueOf(orderedIds)), ip);

        return mapPosts(posts);
    }

    @Transactional
    public Map<String, Object> setHidden(Long id, boolean hidden, Long adminId, String ip) {
        ContentPost post = contentPostRepository.findById(id)
                .orElseThrow(() -> new ApiException("Content post not found", HttpStatus.NOT_FOUND));
        Map<String, Object> before = mapPost(post);
        post.setHidden(hidden);
        post.setUpdatedAt(LocalDateTime.now());
        post.setUpdatedByAdminId(adminId);
        contentPostRepository.save(post);

        auditService.record(adminId, hidden ? "CONTENT_POST_HIDDEN" : "CONTENT_POST_SHOWN",
                "ContentPost", String.valueOf(id), before, mapPost(post), ip);
        return mapPost(post);
    }

    // ------------------------------------------------------------------ versions

    /** Admin view of every past state, newest first. */
    public List<Map<String, Object>> listVersions(Long postId) {
        requirePost(postId);
        return versionRepository.findByPostIdOrderByVersionNoDesc(postId).stream()
                .map(this::mapVersion)
                .toList();
    }

    /**
     * Restores a snapshot. The current state is snapshotted first so a revert is
     * itself undoable — otherwise reverting twice would lose the intermediate edit
     * and there would be no way back to it.
     */
    @Transactional
    public Map<String, Object> revertToVersion(Long postId, int versionNo, Long adminId, String ip) {
        ContentPost post = requirePost(postId);
        ContentPostVersion target = versionRepository.findByPostIdAndVersionNo(postId, versionNo)
                .orElseThrow(() -> new ApiException("Version " + versionNo + " not found for this post",
                        HttpStatus.NOT_FOUND));

        Map<String, Object> before = mapPost(post);
        snapshot(post, adminId);

        post.setTitle(target.getTitle());
        post.setBody(target.getBody());
        post.setStatus(target.getStatus());
        post.setDisplayOrder(target.getDisplayOrder());
        post.setHidden(target.isHidden());
        // publishedAt is deliberately untouched: reverting the copy of an article
        // must not un-publish or re-stamp it, only the wording changes.
        post.setUpdatedAt(LocalDateTime.now());
        post.setUpdatedByAdminId(adminId);
        contentPostRepository.save(post);

        auditService.record(adminId, "CONTENT_POST_REVERTED", "ContentPost", String.valueOf(postId),
                before, mapPost(post), ip);
        return mapPost(post);
    }

    // -------------------------------------------------------------- media library

    public List<Map<String, Object>> listMedia() {
        return mediaAssetRepository.findAllByOrderByCreatedAtDesc().stream().map(this::mapMedia).toList();
    }

    @Transactional
    public Map<String, Object> registerMedia(Map<String, Object> body, Long adminId) {
        String storageKey = trimToNull((String) body.get("storageKey"));
        if (storageKey == null) {
            throw new ApiException("storageKey is required", HttpStatus.BAD_REQUEST);
        }
        if (mediaAssetRepository.existsByStorageKey(storageKey)) {
            throw new ApiException("That file is already in the library", HttpStatus.CONFLICT);
        }
        MediaAsset asset = new MediaAsset();
        asset.setStorageKey(storageKey);
        asset.setOriginalName(String.valueOf(body.getOrDefault("originalName", storageKey)));
        asset.setContentType(trimToNull((String) body.get("contentType")));
        asset.setSizeBytes(longValue(body.get("sizeBytes"), 0L));
        asset.setAltText(trimToNull((String) body.get("altText")));
        asset.setUploadedByAdminId(adminId);
        mediaAssetRepository.save(asset);

        auditService.record(adminId, "MEDIA_UPLOADED", "MediaAsset", String.valueOf(asset.getId()),
                null, mapMedia(asset), null);
        return mapMedia(asset);
    }

    @Transactional
    public void deleteMedia(Long id, Long adminId, String ip) {
        MediaAsset asset = mediaAssetRepository.findById(id)
                .orElseThrow(() -> new ApiException("Media asset not found", HttpStatus.NOT_FOUND));
        auditService.record(adminId, "MEDIA_DELETED", "MediaAsset", String.valueOf(id),
                mapMedia(asset), null, ip);
        mediaAssetRepository.delete(asset);
    }

    // ------------------------------------------------------------------ public read

    /**
     * Published, non-hidden posts of a type in curated order. This is what the
     * landing page reads; it deliberately ignores any caller-supplied filter so a
     * draft cannot be reached by adding a query parameter.
     */
    public List<Map<String, Object>> publicFeed(String type) {
        return mapPosts(contentPostRepository.findPublishedVisible(parseType(type)));
    }

    // ------------------------------------------------------------------ helpers

    private ContentPost requirePost(Long id) {
        return contentPostRepository.findById(id)
                .orElseThrow(() -> new ApiException("Content post not found", HttpStatus.NOT_FOUND));
    }

    private void snapshot(ContentPost post, Long adminId) {
        ContentPostVersion v = new ContentPostVersion();
        v.setPostId(post.getId());
        v.setVersionNo(contentPostRepository.maxVersionNo(post.getId()) + 1);
        v.setType(post.getType());
        v.setTitle(post.getTitle());
        v.setBody(post.getBody());
        v.setStatus(post.getStatus());
        v.setDisplayOrder(post.getDisplayOrder());
        v.setHidden(post.isHidden());
        v.setCreatedByAdminId(adminId);
        versionRepository.save(v);
    }

    private List<Map<String, Object>> mapPosts(List<ContentPost> posts) {
        List<Map<String, Object>> out = new java.util.ArrayList<>(posts.size());
        for (ContentPost p : posts) {
            out.add(mapPost(p));
        }
        return out;
    }

    private Map<String, Object> mapVersion(ContentPostVersion v) {
        Map<String, Object> m = new HashMap<>();
        m.put("id", v.getId());
        m.put("postId", v.getPostId());
        m.put("versionNo", v.getVersionNo());
        m.put("title", v.getTitle());
        m.put("body", v.getBody());
        m.put("status", v.getStatus() != null ? v.getStatus().name() : null);
        m.put("displayOrder", v.getDisplayOrder());
        m.put("hidden", v.isHidden());
        m.put("createdAt", v.getCreatedAt());
        m.put("createdByAdminId", v.getCreatedByAdminId());
        return m;
    }

    private Map<String, Object> mapMedia(MediaAsset a) {
        Map<String, Object> m = new HashMap<>();
        m.put("id", a.getId());
        m.put("storageKey", a.getStorageKey());
        m.put("url", "/api/media/" + a.getStorageKey());
        m.put("originalName", a.getOriginalName());
        m.put("contentType", a.getContentType());
        m.put("sizeBytes", a.getSizeBytes());
        m.put("altText", a.getAltText());
        m.put("uploadedByAdminId", a.getUploadedByAdminId());
        m.put("createdAt", a.getCreatedAt());
        return m;
    }

    private static int intValue(Object v, int fallback) {
        if (v instanceof Number n) return n.intValue();
        if (v == null) return fallback;
        try {
            return Integer.parseInt(String.valueOf(v).trim());
        } catch (NumberFormatException e) {
            throw new ApiException("Expected a whole number but got '" + v + "'", HttpStatus.BAD_REQUEST);
        }
    }

    private static long longValue(Object v, long fallback) {
        if (v instanceof Number n) return n.longValue();
        if (v == null) return fallback;
        try {
            return Long.parseLong(String.valueOf(v).trim());
        } catch (NumberFormatException e) {
            throw new ApiException("Expected a whole number but got '" + v + "'", HttpStatus.BAD_REQUEST);
        }
    }

    private static boolean boolValue(Object v, boolean fallback) {
        if (v instanceof Boolean b) return b;
        if (v == null) return fallback;
        return Boolean.parseBoolean(String.valueOf(v).trim());
    }

    private static String trimToNull(String s) {
        if (s == null) return null;
        String t = s.trim();
        return t.isEmpty() ? null : t;
    }

    private ContentPostType parseType(Object value) {
        if (value == null) return ContentPostType.BLOG;
        try {
            return ContentPostType.valueOf(String.valueOf(value).toUpperCase());
        } catch (IllegalArgumentException e) {
            return ContentPostType.BLOG;
        }
    }

    private Map<String, Object> mapPost(ContentPost p) {
        Map<String, Object> m = new HashMap<>();
        m.put("id", p.getId());
        m.put("type", p.getType() != null ? p.getType().name() : null);
        m.put("title", p.getTitle());
        m.put("body", p.getBody());
        m.put("authorAdminId", p.getAuthorAdminId());
        m.put("status", p.getStatus().name());
        m.put("displayOrder", p.getDisplayOrder());
        m.put("hidden", p.isHidden());
        m.put("slug", p.getSlug());
        m.put("publishedAt", p.getPublishedAt());
        m.put("createdAt", p.getCreatedAt());
        m.put("updatedAt", p.getUpdatedAt());
        m.put("updatedByAdminId", p.getUpdatedByAdminId());
        return m;
    }
}
