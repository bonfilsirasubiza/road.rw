package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.exception.ErrorCodes;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Validates uploaded files by inspecting their actual bytes (magic bytes),
 * not just the client-supplied Content-Type header which is trivially spoofable.
 * This prevents HTML/script polyglots being served from {@code /uploads/**}.
 */
@Component
public class FileValidationService {

    public static final int MAX_MAGIC_PEEK = 16;

    private static final Map<String, Set<byte[]>> TYPE_MAGIC = new ConcurrentHashMap<>();

    static {
        TYPE_MAGIC.put("image/jpeg", Set.of(new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF}));
        TYPE_MAGIC.put("image/png", Set.of(new byte[]{
                (byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A}));
        TYPE_MAGIC.put("image/webp", Set.of(new byte[]{
                'R', 'I', 'F', 'F', 0, 0, 0, 0, 'W', 'E', 'B', 'P'}));
        TYPE_MAGIC.put("image/gif", Set.of(new byte[]{'G', 'I', 'F', '8', '7', 'a'},
                new byte[]{'G', 'I', 'F', '8', '9', 'a'}));
        TYPE_MAGIC.put("application/pdf", Set.of(new byte[]{'%', 'P', 'D', 'F'}));
        TYPE_MAGIC.put("application/zip", Set.of(new byte[]{'P', 'K', 0x03, 0x04}));
        TYPE_MAGIC.put("application/msword", Set.of(new byte[]{'P', 'K', 0x03, 0x04}));
        TYPE_MAGIC.put("application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                Set.of(new byte[]{'P', 'K', 0x03, 0x04}));
        TYPE_MAGIC.put("application/vnd.ms-excel", Set.of(new byte[]{'P', 'K', 0x03, 0x04}));
        TYPE_MAGIC.put("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                Set.of(new byte[]{'P', 'K', 0x03, 0x04}));
        TYPE_MAGIC.put("application/vnd.ms-powerpoint", Set.of(new byte[]{'P', 'K', 0x03, 0x04}));
        TYPE_MAGIC.put("application/vnd.openxmlformats-officedocument.presentationml.presentation",
                Set.of(new byte[]{'P', 'K', 0x03, 0x04}));
        TYPE_MAGIC.put("audio/mpeg", Set.of(new byte[]{(byte) 0xFF, (byte) 0xFB}));
        TYPE_MAGIC.put("audio/wav", Set.of(new byte[]{'R', 'I', 'F', 'F', 0, 0, 0, 0, 'W', 'A', 'V', 'E'}));
        TYPE_MAGIC.put("audio/x-wav", Set.of(new byte[]{'R', 'I', 'F', 'F', 0, 0, 0, 0, 'W', 'A', 'V', 'E'}));
        TYPE_MAGIC.put("audio/mp4", Set.of(new byte[]{
                0x00, 0x00, 0x00, 0x00, 'f', 't', 'y', 'p'}));
        TYPE_MAGIC.put("video/mp4", Set.of(new byte[]{
                0x00, 0x00, 0x00, 0x00, 'f', 't', 'y', 'p'}));
        TYPE_MAGIC.put("video/quicktime", Set.of(new byte[]{
                0x00, 0x00, 0x00, 0x00, 'f', 't', 'y', 'p'}));
    }

    private static final Set<String> TEXTUAL = Set.of("text/plain");
    private static final Set<String> FLEXIBLE = Set.of(
            "audio/ogg", "audio/webm", "audio/aac", "audio/flac", "video/webm");

    /**
     * Validates an image upload strictly: the actual bytes must match the claimed
     * image type. Rejects anything whose bytes look like text/HTML/SVG/script.
     */
    public void validateImage(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ApiException("No image file supplied", HttpStatus.BAD_REQUEST, ErrorCodes.FILE_EMPTY);
        }
        String contentType = normalize(file.getContentType());
        if (contentType == null || !contentType.startsWith("image/")) {
            throw new ApiException("Only JPEG, PNG, WEBP and GIF images are allowed",
                HttpStatus.BAD_REQUEST, ErrorCodes.FILE_TYPE_NOT_ALLOWED);
        }
        if (file.getSize() > 5 * 1024 * 1024) {
            throw new ApiException("Image must be 5MB or smaller", HttpStatus.BAD_REQUEST);
        }
        byte[] head = peek(file, MAX_MAGIC_PEEK);
        if (!matches(head, TYPE_MAGIC.get(contentType))) {
            throw new ApiException("File content does not match its declared image type",
                    HttpStatus.BAD_REQUEST, ErrorCodes.FILE_TYPE_NOT_ALLOWED);
        }
    }

    /**
     * Validates a chat attachment: only a whitelist of types is accepted and the
     * actual bytes must match the claimed type.
     */
    public void validateAttachment(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ApiException("No file supplied", HttpStatus.BAD_REQUEST, ErrorCodes.FILE_EMPTY);
        }
        String contentType = normalize(file.getContentType());

        if (TEXTUAL.contains(contentType)) {
            if (!isSingleByteText(file)) {
                throw new ApiException("Declared text file contains binary data",
                    HttpStatus.BAD_REQUEST, ErrorCodes.FILE_TYPE_NOT_ALLOWED);
            }
            return;
        }

        byte[] head = peek(file, MAX_MAGIC_PEEK);
        if (FLEXIBLE.contains(contentType)) {
            rejectTextPolyglot(head);
            return;
        }

        Set<byte[]> expected = TYPE_MAGIC.get(contentType);
        if (expected == null) {
            throw new ApiException("This file type is not supported",
                    HttpStatus.BAD_REQUEST, ErrorCodes.FILE_TYPE_NOT_ALLOWED,
                    java.util.Map.of("contentType", String.valueOf(contentType)));
        }
        if (!matches(head, expected)) {
            throw new ApiException("File content does not match its declared type",
                    HttpStatus.BAD_REQUEST, ErrorCodes.FILE_TYPE_NOT_ALLOWED);
        }
    }

    /** Convenience for copy-paste with declared extensions. */
    public byte[] peek(MultipartFile file, int maxBytes) {
        byte[] buffer = new byte[maxBytes];
        int read = 0;
        try (InputStream in = file.getInputStream()) {
            read = in.read(buffer);
        } catch (IOException ex) {
            throw new ApiException("Could not read the uploaded file", HttpStatus.BAD_REQUEST);
        }
        if (read < 0) {
            return new byte[0];
        }
        byte[] result = new byte[read];
        System.arraycopy(buffer, 0, result, 0, read);
        return result;
    }

    private String normalize(String contentType) {
        if (contentType == null) {
            return null;
        }
        int semi = contentType.indexOf(';');
        return (semi > 0 ? contentType.substring(0, semi) : contentType).trim().toLowerCase();
    }

    private boolean matches(byte[] head, Set<byte[]> signatures) {
        if (signatures == null) {
            return false;
        }
        for (byte[] variant : signatures) {
            if (matchesSignature(head, variant)) {
                return true;
            }
        }
        return false;
    }

    private boolean matchesSignature(byte[] head, byte[] variant) {
        if (head.length < variant.length) {
            return false;
        }
        for (int i = 0; i < variant.length; i++) {
            if (variant[i] == 0) {
                continue;
            }
            if (variant[i] != head[i]) {
                return false;
            }
        }
        return true;
    }

    private boolean isSingleByteText(MultipartFile file) {
        byte[] head = peek(file, MAX_MAGIC_PEEK);
        if (head.length == 0) {
            return false;
        }
        for (byte b : head) {
            if (b < 0x09) {
                return false;
            }
        }
        return true;
    }

    private void rejectTextPolyglot(byte[] head) {
        if (head.length >= 4 && (head[0] == '<' || head[0] == '%')) {
            throw new ApiException("File content looks like text/markup and is not allowed",
                    HttpStatus.BAD_REQUEST);
        }
    }
}