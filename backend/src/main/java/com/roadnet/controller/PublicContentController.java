package com.roadnet.controller;

import com.roadnet.service.ContentService;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;

/**
 * Public, unauthenticated content feed.
 *
 * <p>Deliberately separate from {@link AdminContentController} so the read surface
 * cannot inherit its SUPER_ADMIN guard. Only published, non-hidden rows are ever
 * returned and there is no parameter that can widen that.
 */
@RestController
@RequestMapping("/api/content")
public class PublicContentController {

    private final ContentService contentService;

    public PublicContentController(ContentService contentService) {
        this.contentService = contentService;
    }

    @GetMapping("/{type}")
    public ResponseEntity<List<Map<String, Object>>> feed(
            @PathVariable String type,
            // Short shared cache: content changes are infrequent, but hiding a post
            // should not require a hard refresh by every visitor.
            @RequestParam(defaultValue = "true") boolean fresh) {
        List<Map<String, Object>> items = contentService.publicFeed(type);
        if (fresh) {
            return ResponseEntity.ok()
                    .cacheControl(CacheControl.maxAge(30, TimeUnit.SECONDS).cachePublic())
                    .body(items);
        }
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(items);
    }

    @GetMapping("/types/{type}")
    public ResponseEntity<List<Map<String, Object>>> feedAlias(
            @PathVariable String type,
            @RequestParam(defaultValue = "true") boolean fresh) {
        return feed(type, fresh);
    }
}