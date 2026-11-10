package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.Message;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

/**
 * Stores chat attachments under the 20MB / ZIP policy.
 *
 * <p>A file of 20MB or less is written to disk unchanged and linked directly. A
 * larger file (up to {@link AttachmentPolicy#MAX_RAW_UPLOAD_BYTES}) is wrapped
 * in a single-entry ZIP archive and the message links to the archive, so the
 * oversized upload still completes instead of being refused outright.
 *
 * <p>Note on expectations: ZIP only compresses compressible content. Wrapping a
 * 30MB already-compressed video yields an archive of roughly the same size —
 * the archive is a container, not a shrink. Compressible bundles (documents,
 * archives, text) shrink as expected.
 */
@Service
public class AttachmentStorageService {

    private final String uploadsDir;

    public AttachmentStorageService(@Value("${roadnet.uploads.dir}") String uploadsDir) {
        this.uploadsDir = uploadsDir;
    }

    /** The outcome of storing one upload. */
    public record StoredAttachment(String url, String displayName, long size,
                                   String mimeType, Message.MessageType type,
                                   boolean compressed) {
    }

public StoredAttachment store(MultipartFile file, Long connectionId) {
        long size = file.getSize();
        if (AttachmentPolicy.exceedsHardLimit(size)) {
            throw tooLarge(size);
        }

        String originalName = sanitizeFilename(file.getOriginalFilename());
        String contentType = file.getContentType() == null
                ? "application/octet-stream" : file.getContentType();

        if (AttachmentPolicy.needsCompression(size)) {
            String archiveName = stripExtension(originalName) + ".zip";
            String url = writeZip(file, connectionId, archiveName);
            return new StoredAttachment(url, archiveName, size, "application/zip",
                    Message.MessageType.DOCUMENT, true);
        }

        String fileName = UUID.randomUUID() + extensionFor(contentType);
        Path target = resolve(connectionId, fileName);
        try {
            file.transferTo(target.toAbsolutePath());
        } catch (IOException ex) {
            throw new ApiException("Could not store the attachment", HttpStatus.INTERNAL_SERVER_ERROR);
        }
        return new StoredAttachment(url(connectionId, fileName), originalName, size, contentType,
                categoryOf(contentType), false);
    }

    private ApiException tooLarge(long size) {
        return new ApiException("This file is too large to send. The maximum is "
                        + AttachmentPolicy.megabytes(AttachmentPolicy.hardMaxBytes())
                        + " and this file is " + AttachmentPolicy.megabytes(size) + ".",
                HttpStatus.PAYLOAD_TOO_LARGE,
                com.roadnet.exception.ErrorCodes.FILE_TOO_LARGE,
                java.util.Map.of(
                        "hardMaxBytes", AttachmentPolicy.hardMaxBytes(),
                        "softMaxBytes", AttachmentPolicy.MAX_ATTACHMENT_BYTES));
    }

    /**
     * Wraps the upload in a ZIP. The entry is DEFLATED so compressible content
     * genuinely shrinks; the resulting archive is what the message links to.
     *
     * <p>If the archive is still over the hard ceiling — which happens when the
     * content was already compressed — it is deleted and the upload refused,
     * rather than stored and discovered as undeliverable by the receiver.
     */
    private String writeZip(MultipartFile file, Long connectionId, String archiveName) {
        String fileName = UUID.randomUUID() + ".zip";
        Path target = resolve(connectionId, fileName);
        String entryName = sanitizeFilename(file.getOriginalFilename());

        try (OutputStream out = Files.newOutputStream(target);
             ZipOutputStream zip = new ZipOutputStream(out)) {
            zip.setLevel(6);
            ZipEntry entry = new ZipEntry(entryName);
            // A fixed timestamp keeps the archive byte-identical for the same
            // input, which matters for caching and for the moderation cache key.
            entry.setTime(0L);
            zip.putNextEntry(entry);
            try (InputStream in = file.getInputStream()) {
                in.transferTo(zip);
            }
            zip.closeEntry();
        } catch (IOException ex) {
            throw new ApiException("Could not compress the attachment into a zip archive",
                    HttpStatus.INTERNAL_SERVER_ERROR);
        }

        long archiveSize;
        try {
            archiveSize = Files.size(target);
        } catch (IOException ex) {
            throw new ApiException("Could not store the compressed attachment",
                    HttpStatus.INTERNAL_SERVER_ERROR);
        }
        if (AttachmentPolicy.archiveStillTooLarge(archiveSize)) {
            try {
                Files.deleteIfExists(target);
            } catch (IOException ignored) {
                // Best effort: the refusal below is what matters to the member.
            }
            throw new ApiException("Zipping did not bring this file under the "
                            + AttachmentPolicy.megabytes(AttachmentPolicy.hardMaxBytes())
                            + " limit, so it cannot be sent. Try a smaller or less compressed file.",
                    HttpStatus.PAYLOAD_TOO_LARGE,
                    com.roadnet.exception.ErrorCodes.FILE_TOO_LARGE,
                    java.util.Map.of("hardMaxBytes", AttachmentPolicy.hardMaxBytes()));
        }
        return url(connectionId, fileName);
    }

    private Path resolve(Long connectionId, String fileName) {
        Path dir = Paths.get(uploadsDir, "chat", String.valueOf(connectionId)).toAbsolutePath().normalize();
        try {
            Files.createDirectories(dir);
        } catch (IOException ex) {
            throw new ApiException("Could not prepare attachment storage", HttpStatus.INTERNAL_SERVER_ERROR);
        }
        Path target = dir.resolve(fileName).normalize();
        // Defensive: the stored name is generated above, but never allow a path
        // to escape the per-connection directory.
        if (!target.startsWith(dir)) {
            throw new ApiException("Invalid attachment name", HttpStatus.BAD_REQUEST);
        }
        return target;
    }

    private String url(Long connectionId, String fileName) {
        return "/api/chat/" + connectionId + "/attachments/" + fileName;
    }

    public static Message.MessageType categoryOf(String contentType) {
        String ct = contentType == null ? "" : contentType.toLowerCase();
        if (ct.startsWith("image/")) return Message.MessageType.IMAGE;
        if (ct.startsWith("audio/")) return Message.MessageType.AUDIO;
        if (ct.startsWith("video/")) return Message.MessageType.VIDEO;
        return Message.MessageType.DOCUMENT;
    }

    public static String sanitizeFilename(String original) {
        if (original == null || original.isBlank()) {
            return "file";
        }
        String cleaned = original;
        int slash = Math.max(original.lastIndexOf('/'), original.lastIndexOf('\\'));
        if (slash >= 0) {
            cleaned = original.substring(slash + 1);
        }
        cleaned = cleaned.replaceAll("[\\x00-\\x1F\\x7F]", "").trim();
        if (cleaned.isEmpty()) {
            cleaned = "file";
        }
        return cleaned.length() > 180 ? cleaned.substring(0, 180) : cleaned;
    }

    private static String stripExtension(String name) {
        int dot = name.lastIndexOf('.');
        return dot > 0 ? name.substring(0, dot) : name;
    }

    private static String extensionFor(String contentType) {
        if (contentType == null) {
            return ".bin";
        }
        return switch (contentType.toLowerCase()) {
            case "image/jpeg" -> ".jpg";
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            case "image/gif" -> ".gif";
            case "application/pdf" -> ".pdf";
            case "text/plain" -> ".txt";
            case "application/zip" -> ".zip";
            case "application/msword" -> ".doc";
            case "application/vnd.openxmlformats-officedocument.wordprocessingml.document" -> ".docx";
            case "application/vnd.ms-excel" -> ".xls";
            case "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" -> ".xlsx";
            case "application/vnd.ms-powerpoint" -> ".ppt";
            case "application/vnd.openxmlformats-officedocument.presentationml.presentation" -> ".pptx";
            case "audio/mpeg" -> ".mp3";
            case "audio/ogg" -> ".ogg";
            case "audio/webm" -> ".webm";
            case "audio/wav", "audio/x-wav" -> ".wav";
            case "audio/mp4", "audio/x-m4a" -> ".m4a";
            case "audio/aac" -> ".aac";
            case "audio/flac" -> ".flac";
            case "video/mp4" -> ".mp4";
            case "video/webm" -> ".webm";
            case "video/quicktime" -> ".mov";
            default -> ".bin";
        };
    }
}
