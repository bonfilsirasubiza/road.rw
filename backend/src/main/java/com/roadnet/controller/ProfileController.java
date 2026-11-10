package com.roadnet.controller;

import com.roadnet.dto.UserResponse;
import com.roadnet.dto.UserVerificationStatusResponse;
import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.ProfileService;
import com.roadnet.service.ModerationService;
import com.roadnet.service.UserMapper;
import com.roadnet.service.VerificationService;
import com.roadnet.service.trust.AccountTrustService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/me")
public class ProfileController {

    private final ProfileService profileService;
    private final UserMapper userMapper;
    private final AccountTrustService accountTrustService;
    private final VerificationService verificationService;
    private final String uploadsDir;
    private final com.roadnet.service.FileValidationService fileValidationService;
    private final ModerationService moderationService;

    public ProfileController(ProfileService profileService, UserMapper userMapper,
                             AccountTrustService accountTrustService,
                             VerificationService verificationService,
                             @Value("${roadnet.uploads.dir}") String uploadsDir,
                             com.roadnet.service.FileValidationService fileValidationService,
                             ModerationService moderationService) {
        this.profileService = profileService;
        this.userMapper = userMapper;
        this.accountTrustService = accountTrustService;
        this.verificationService = verificationService;
        this.uploadsDir = uploadsDir;
        this.fileValidationService = fileValidationService;
        this.moderationService = moderationService;
    }

    @PostMapping("/languages")
    public UserResponse addLanguages(@RequestBody Map<String, List<String>> body) {
        User user = profileService.addLanguages(CurrentUser.get().getId(), body.get("languages"));
        return userMapper.toResponse(user);
    }

    @PostMapping("/profile-image")
    public UserResponse uploadProfileImage(@RequestParam("file") MultipartFile file) {
        User user = CurrentUser.get();
        String path = saveImage(file, "profile");
        return userMapper.toResponse(profileService.setProfileImage(user.getId(), path));
    }

    @PostMapping("/background-image")
    public UserResponse uploadBackgroundImage(@RequestParam("file") MultipartFile file) {
        User user = CurrentUser.get();
        String path = saveImage(file, "background");
        return userMapper.toResponse(profileService.setBackgroundImage(user.getId(), path));
    }

    @GetMapping("/verification/status")
    public UserVerificationStatusResponse verificationStatus() {
        return accountTrustService.status(CurrentUser.get().getId());
    }

    /**
     * Stores the identity scan captured in the onboarding identity step and
     * returns a private reference the client echoes back in
     * {@code POST /me/profile/complete}. Accepted types are validated by magic
     * bytes (JPEG/PNG/WEBP + PDF), so a renamed HTML/SVG file is rejected.
     */
    /**
     * Attempts identity verification. Enforces a 5-attempt lockout per 24-hour
     * window, rejects duplicate document numbers, and falls back to manual
     * review when OCR is unavailable. The raw document number is never stored;
     * only its hash + last-4 are recorded.
     */
    @PostMapping("/identity-verification")
    public ResponseEntity<Map<String, Object>> verifyIdentity(@RequestBody Map<String, Object> body) {
        User user = CurrentUser.get();
        String idNumber = (String) body.get("idNumber");
        if (idNumber == null || idNumber.isBlank()) {
            throw new ApiException("Document number is required", HttpStatus.BAD_REQUEST);
        }
        // Hash the number server-side; never store or return the raw value.
        String idNumberHash = com.roadnet.service.idVerification.IdVerificationUtil.hashId(idNumber);
        String idNumberLast4 = idNumber.length() >= 4 ? idNumber.substring(idNumber.length() - 4) : idNumber;
        String channel = "ID";

        Map<String, Object> result = verificationService.attemptIdentityVerification(
                user.getId(), idNumberHash, idNumberLast4, channel);
        return ResponseEntity.ok(result);
    }

    @PostMapping("/identity-document")
    public Map<String, String> uploadIdentityDocument(@RequestParam("file") MultipartFile file) {
        fileValidationService.validateAttachment(file);
        if (file.getSize() > 10 * 1024 * 1024) {
            throw new ApiException("Document must be 10MB or smaller", HttpStatus.BAD_REQUEST);
        }
        String url = storeIdentityDocument(file);
        return Map.of("url", url);
    }

    private String storeIdentityDocument(MultipartFile file) {
        String contentType = file.getContentType() == null ? "" : file.getContentType().toLowerCase();
        String ext = switch (contentType) {
            case "image/jpeg" -> ".jpg";
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            case "image/gif" -> ".gif";
            case "application/pdf" -> ".pdf";
            default -> ".bin";
        };
        try {
            Path dir = Paths.get(uploadsDir, "identity");
            Files.createDirectories(dir);
            String fileName = UUID.randomUUID() + ext;
            Path target = dir.resolve(fileName);
            file.transferTo(target.toAbsolutePath());
            return "/uploads/identity/" + fileName;
        } catch (IOException ex) {
            throw new ApiException("Could not store the uploaded document", HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    private String saveImage(MultipartFile file, String kind) {
        fileValidationService.validateImage(file);
        String contentType = file.getContentType();
        try {
            String ext = switch (contentType.toLowerCase()) {
                case "image/jpeg" -> ".jpg";
                case "image/png" -> ".png";
                case "image/webp" -> ".webp";
                case "image/gif" -> ".gif";
                default -> ".img";
            };
            Path dir = Paths.get(uploadsDir, kind);
            Files.createDirectories(dir);
            String fileName = UUID.randomUUID() + ext;
            Path target = dir.resolve(fileName);
            file.transferTo(target.toAbsolutePath());
            String url = "/uploads/" + kind + "/" + fileName;

            byte[] bytes = file.getBytes();
            var result = moderationService.moderate(bytes, url, CurrentUser.get().getId(), kind);
            moderationService.enforceApproved(result, kind + " image");

            return url;
        } catch (IOException ex) {
            throw new ApiException("Could not store the uploaded image", HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
}