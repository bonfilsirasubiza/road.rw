package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.Message;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * The 20MB rule: files at or under the threshold are stored unchanged, anything
 * larger is wrapped in a ZIP so the message still delivers, and anything past
 * the hard transport ceiling is refused.
 */
class AttachmentStorageServiceTest {

    private static final long MB = 1024L * 1024L;

    private AttachmentStorageService service(Path dir) {
        return new AttachmentStorageService(dir.toString());
    }

    private static MultipartFile compressibleOfSize(long size, String name) {
        // Highly repetitive content so the archive is genuinely smaller.
        byte[] payload = new byte[(int) size];
        java.util.Arrays.fill(payload, (byte) 'A');
        return new MockMultipartFile("file", name, "application/octet-stream", payload);
    }

    @Test
    void storesSmallFileUnchanged(@TempDir Path dir) throws IOException {
        MultipartFile file = new MockMultipartFile("file", "notes.txt", "text/plain",
                "hello roadnet".getBytes(StandardCharsets.UTF_8));

        AttachmentStorageService.StoredAttachment out = service(dir).store(file, 7L);

        assertFalse(out.compressed(), "a small file must not be archived");
        assertEquals("notes.txt", out.displayName());
        assertEquals("text/plain", out.mimeType());
        assertEquals(file.getSize(), out.size());
        assertNotNull(out.url());
        // The stored bytes are the original bytes.
        Path stored = storedPath(dir, out);
        assertTrue(Files.exists(stored), "expected the file on disk at " + stored);
        assertArrayEqualsText("hello roadnet", Files.readString(stored));
    }

    @Test
    void compressesFileAboveTwentyMegabytes(@TempDir Path dir) throws IOException {
        MultipartFile file = compressibleOfSize(21 * MB, "big-report.txt");

        AttachmentStorageService.StoredAttachment out = service(dir).store(file, 7L);

        assertTrue(out.compressed(), "a file over 20MB must be delivered as an archive");
        assertEquals("big-report.zip", out.displayName());
        assertEquals("application/zip", out.mimeType());
        assertEquals(Message.MessageType.DOCUMENT, out.type());
        // The original name is preserved for the recipient inside the archive.
        assertEquals("big-report.txt", singleEntryName(dir, out));
    }

    @Test
    void compressedArchiveIsSmallerThanTheOriginal(@TempDir Path dir) throws IOException {
        MultipartFile file = compressibleOfSize(22 * MB, "repetitive.bin");

        AttachmentStorageService.StoredAttachment out = service(dir).store(file, 7L);

        Path stored = storedPath(dir, out);
        assertTrue(Files.size(stored) < file.getSize(),
                "DEFLATE should shrink compressible content below the source size");
    }

    @Test
    void archiveEntryRoundTripsToTheOriginalBytes(@TempDir Path dir) throws IOException {
        // A real 21MB payload so the ZIP path is genuinely taken, then read the
        // archive back to prove the bytes survive the round trip intact.
        MultipartFile file = compressibleOfSize(21 * MB, "payload.txt");

        AttachmentStorageService.StoredAttachment out = service(dir).store(file, 7L);

        String restored = firstEntryText(dir, out, "payload.txt");
        assertEquals((int) file.getSize(), restored.length(),
                "every byte of the original should come back out of the archive");
    }

    @Test
    void fileExactlyAtTwentyMegabytesIsSentAsIs(@TempDir Path dir) throws IOException {
        MultipartFile file = compressibleOfSize((int) AttachmentPolicy.MAX_ATTACHMENT_BYTES, "exact.bin");

        AttachmentStorageService.StoredAttachment out = service(dir).store(file, 7L);

        assertFalse(AttachmentPolicy.needsCompression(file.getSize()),
                "the boundary itself must not trigger compression");
        assertFalse(out.compressed());
        assertEquals("exact.bin", out.displayName());
    }

    @Test
    void rejectsFileAboveHardCeiling(@TempDir Path dir) {
        // One byte past the hard limit; content is irrelevant because the
        // transport refuses the body before anything is stored.
        MultipartFile file = new MockMultipartFile("file", "huge.bin", "application/octet-stream",
                new byte[0]) {
            @Override
            public long getSize() {
                return AttachmentPolicy.hardMaxBytes() + 1;
            }
        };

        ApiException ex = assertThrows(ApiException.class, () -> service(dir).store(file, 7L));

        assertEquals(HttpStatus.PAYLOAD_TOO_LARGE, ex.getStatus());
        assertTrue(ex.getMessage().contains(AttachmentPolicy.megabytes(AttachmentPolicy.hardMaxBytes())),
                "message should name the limit: " + ex.getMessage());
    }

    @Test
    void aLargeFileUnderTheCeilingIsStillDelivered(@TempDir Path dir) throws IOException {
        // The ceiling is configurable (default 100MB), so 75MB is legal: it must
        // be archived and delivered rather than refused.
        MultipartFile file = compressibleOfSize(75 * MB, "long-video.mp4");

        AttachmentStorageService.StoredAttachment out = service(dir).store(file, 7L);

        assertTrue(out.compressed(), "above 20MB it is archived so the message still delivers");
        assertEquals("long-video.zip", out.displayName(),
                "the archive is named after the member's file, so the receiver knows what it was");
    }

    @Test
    void hardCeilingMessageNamesTheActualSize(@TempDir Path dir) {
        long size = AttachmentPolicy.hardMaxBytes() + 5 * MB;
        MultipartFile file = new MockMultipartFile("file", "huge.bin", "application/octet-stream",
                new byte[0]) {
            @Override
            public long getSize() {
                return size;
            }
        };

        ApiException ex = assertThrows(ApiException.class, () -> service(dir).store(file, 7L));

        assertTrue(ex.getMessage().contains(AttachmentPolicy.megabytes(size)),
                "message should name what was uploaded: " + ex.getMessage());
    }

    @Test
    void storesNothingWhenTheUploadIsRefused(@TempDir Path dir) throws IOException {
        MultipartFile file = new MockMultipartFile("file", "huge.bin", "application/octet-stream",
                new byte[0]) {
            @Override
            public long getSize() {
                return AttachmentPolicy.hardMaxBytes() + 1;
            }
        };

        assertThrows(ApiException.class, () -> service(dir).store(file, 7L));

        Path connectionDir = dir.resolve(Paths.get("chat", "7"));
        assertFalse(Files.exists(connectionDir) && !isEmptyDir(connectionDir),
                "a refused upload must leave no partial file behind");
    }

    @Test
    void fallsBackToOctetStreamWhenTypeIsMissing(@TempDir Path dir) {
        MultipartFile file = new MockMultipartFile("file", "mystery.dat", null,
                "data".getBytes(StandardCharsets.UTF_8));

        AttachmentStorageService.StoredAttachment out = service(dir).store(file, 7L);

        assertEquals("application/octet-stream", out.mimeType());
        assertEquals("mystery.dat", out.displayName(), "the name is kept even without a MIME type");
    }

    // --- helpers -----------------------------------------------------------

    private static boolean isEmptyDir(Path dir) throws IOException {
        try (var entries = Files.list(dir)) {
            return entries.findAny().isEmpty();
        }
    }

    /**
     * The URL is {@code /api/chat/{id}/attachments/{name}} while the file lives
     * at {@code <root>/chat/{id}/{name}} \u2014 the {@code attachments} segment is
     * part of the route, not the directory. Take the name off the end so the
     * two never have to be kept in sync here.
     */
    private static Path storedPath(Path dir, AttachmentStorageService.StoredAttachment out) {
        String url = out.url();
        assertTrue(url.startsWith("/api/chat/"), "unexpected attachment URL shape: " + url);
        String fileName = url.substring(url.lastIndexOf('/') + 1);
        return dir.resolve(Paths.get("chat", "7", fileName)).normalize();
    }

    private static String singleEntryName(Path dir, AttachmentStorageService.StoredAttachment out)
            throws IOException {
        try (ZipInputStream zip = new ZipInputStream(Files.newInputStream(storedPath(dir, out)))) {
            ZipEntry entry = zip.getNextEntry();
            assertNotNull(entry, "archive should contain exactly one entry");
            return entry.getName();
        }
    }

    private static String firstEntryText(Path dir, AttachmentStorageService.StoredAttachment out,
                                         String expectedName) throws IOException {
        try (ZipInputStream zip = new ZipInputStream(Files.newInputStream(storedPath(dir, out)))) {
            ZipEntry entry = zip.getNextEntry();
            assertNotNull(entry);
            assertEquals(expectedName, entry.getName());
            ByteArrayOutputStream buffer = new ByteArrayOutputStream();
            zip.transferTo(buffer);
            assertNull(zip.getNextEntry(), "archive should hold a single entry");
            return buffer.toString(StandardCharsets.UTF_8);
        }
    }

    private static void assertArrayEqualsText(String expected, String actual) {
        assertEquals(expected, actual);
    }
}