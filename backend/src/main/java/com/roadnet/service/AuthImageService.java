package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.AuthImage;
import com.roadnet.repository.AuthImageRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class AuthImageService {

    private final AuthImageRepository repository;
    private final AuditService auditService;

    public AuthImageService(AuthImageRepository repository, AuditService auditService) {
        this.repository = repository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> publicSlides() {
        return repository.findByDeletedAtIsNullAndActiveTrueOrderBySortOrderAscIdAsc().stream()
                .map(this::toPublicSlide)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AuthImage> listForAdmin() {
        return repository.findByDeletedAtIsNullOrderBySortOrderAscIdAsc();
    }

    @Transactional
    public AuthImage create(AuthImage input, Long adminId, String ip) {
        validate(input);
        AuthImage image = new AuthImage();
        copy(input, image);
        image.setUpdatedBy(adminId);
        AuthImage saved = repository.save(image);
        auditService.record(adminId, "AUTH_SLIDE_CREATED", "AuthImage",
                String.valueOf(saved.getId()), null, toPublicSlide(saved), ip);
        return saved;
    }

    @Transactional
    public AuthImage update(Long id, AuthImage input, Long adminId, String ip) {
        AuthImage image = repository.findById(id)
                .orElseThrow(() -> new ApiException("Auth slide not found", HttpStatus.NOT_FOUND));
        validate(input);
        Map<String, Object> before = toPublicSlide(image);
        copy(input, image);
        image.setUpdatedBy(adminId);
        AuthImage saved = repository.save(image);
        auditService.record(adminId, "AUTH_SLIDE_UPDATED", "AuthImage",
                String.valueOf(id), before, toPublicSlide(saved), ip);
        return saved;
    }

    @Transactional
    public Map<String, String> delete(Long id, Long adminId, String ip) {
        AuthImage image = repository.findById(id)
                .orElseThrow(() -> new ApiException("Auth slide not found", HttpStatus.NOT_FOUND));
        Map<String, Object> before = toPublicSlide(image);
        image.setActive(false);
        image.setDeletedAt(java.time.LocalDateTime.now());
        image.setUpdatedBy(adminId);
        repository.save(image);
        auditService.record(adminId, "AUTH_SLIDE_DELETED", "AuthImage",
                String.valueOf(id), before, null, ip);
        return Map.of("status", "deleted");
    }

    private void validate(AuthImage input) {
        if (input == null) {
            throw new ApiException("Slide payload is required", HttpStatus.BAD_REQUEST);
        }
        String url = input.getImageUrl() == null ? "" : input.getImageUrl().trim();
        if (url.isEmpty() || url.length() > 512) {
            throw new ApiException("An image URL up to 512 characters is required", HttpStatus.BAD_REQUEST);
        }
        boolean safe = url.startsWith("/assets/") || url.startsWith("/uploads/")
                || url.startsWith("https://") || url.startsWith("http://");
        if (!safe) {
            throw new ApiException("Image URL must be a relative /assets or /uploads path, or http(s) URL",
                    HttpStatus.BAD_REQUEST);
        }
        if (input.getImageAlt() != null && input.getImageAlt().length() > 255) {
            throw new ApiException("Alt text must be at most 255 characters", HttpStatus.BAD_REQUEST);
        }
        if (input.getBadge() != null && input.getBadge().length() > 120) {
            throw new ApiException("Badge must be at most 120 characters", HttpStatus.BAD_REQUEST);
        }
        if (input.getQuote() != null && input.getQuote().length() > 2000) {
            throw new ApiException("Quote must be at most 2000 characters", HttpStatus.BAD_REQUEST);
        }
        if (input.getQuoteAuthor() != null && input.getQuoteAuthor().length() > 255) {
            throw new ApiException("Quote author must be at most 255 characters", HttpStatus.BAD_REQUEST);
        }
    }

    private void copy(AuthImage from, AuthImage to) {
        to.setImageUrl(from.getImageUrl().trim());
        to.setImageAlt(from.getImageAlt() == null ? "" : from.getImageAlt().trim());
        to.setBadge(blankToNull(from.getBadge()));
        to.setQuote(blankToNull(from.getQuote()));
        to.setQuoteAuthor(blankToNull(from.getQuoteAuthor()));
        to.setSortOrder(from.getSortOrder());
        to.setActive(from.isActive());
    }

    private String blankToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private Map<String, Object> toPublicSlide(AuthImage image) {
        Map<String, Object> slide = new LinkedHashMap<>();
        slide.put("id", image.getId());
        slide.put("img", image.getImageUrl());
        slide.put("imgAlt", image.getImageAlt());
        slide.put("badge", image.getBadge());
        slide.put("quote", image.getQuote());
        slide.put("quoteAuthor", image.getQuoteAuthor());
        return slide;
    }
}
