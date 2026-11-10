package com.roadnet.service;

import com.roadnet.exception.ApiException;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

class FileValidationServiceTest {

    private final FileValidationService validator = new FileValidationService();

    @Test
    void acceptsRealJpegAsImage() {
        byte[] jpg = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0x00, 0x10, 'J', 'F', 'I', 'F'};
        assertDoesNotThrow(() -> validator.validateImage(mock("image/jpeg", jpg)));
    }

    @Test
    void acceptsRealPngAsImage() {
        byte[] png = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D};
        assertDoesNotThrow(() -> validator.validateImage(mock("image/png", png)));
    }

    @Test
    void rejectsHtmlDisguisedAsImage() {
        byte[] html = "<html><script>alert(1)</script></html>".getBytes(StandardCharsets.UTF_8);
        assertThrows(ApiException.class, () -> validator.validateImage(mock("image/png", html)));
    }

    @Test
    void rejectsSvgDisguisedAsImage() {
        byte[] svg = "<svg onload=alert(1)></svg>".getBytes(StandardCharsets.UTF_8);
        assertThrows(ApiException.class, () -> validator.validateImage(mock("image/jpeg", svg)));
    }

    @Test
    void rejectsMismatchedMagicBytes() {
        byte[] pngBytes = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A};
        assertThrows(ApiException.class, () -> validator.validateImage(mock("image/jpeg", pngBytes)));
    }

    @Test
    void rejectsEmptyFile() {
        assertThrows(ApiException.class, () -> validator.validateImage(mock("image/png", new byte[0])));
    }

    @Test
    void acceptsRealPdfAsAttachment() {
        byte[] pdf = {'%', 'P', 'D', 'F', '-', '1', '.', '7'};
        assertDoesNotThrow(() -> validator.validateAttachment(mock("application/pdf", pdf)));
    }

    @Test
    void rejectsHtmlDisguisedAsPdf() {
        byte[] html = "<!DOCTYPE html><p>x</p>".getBytes(StandardCharsets.UTF_8);
        assertThrows(ApiException.class, () -> validator.validateAttachment(mock("application/pdf", html)));
    }

    @Test
    void acceptsZipArchive() {
        byte[] zip = {'P', 'K', 0x03, 0x04, 0x14, 0x00, 0x00, 0x00};
        assertDoesNotThrow(() -> validator.validateAttachment(mock("application/zip", zip)));
    }

    @Test
    void acceptsMp4WithVariableBoxSize() {
        byte[] mp4 = {0x00, 0x00, 0x00, 0x20, 'f', 't', 'y', 'p', 'i', 's', 'o', 'm'};
        assertDoesNotThrow(() -> validator.validateAttachment(mock("video/mp4", mp4)));
    }

    @Test
    void acceptsPlainTextAttachment() {
        byte[] text = "hello world".getBytes(StandardCharsets.UTF_8);
        assertDoesNotThrow(() -> validator.validateAttachment(mock("text/plain", text)));
    }

    @Test
    void rejectsBinaryDisguisedAsText() {
        byte[] bin = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A};
        assertThrows(ApiException.class, () -> validator.validateAttachment(mock("text/plain", bin)));
    }

    @Test
    void rejectsUnsupportedAttachmentType() {
        byte[] exe = {'M', 'Z', (byte) 0x90, 0x00};
        assertThrows(ApiException.class, () -> validator.validateAttachment(mock("application/x-msdownload", exe)));
    }

    private MockMultipartFile mock(String contentType, byte[] bytes) {
        return new MockMultipartFile("file", "f.bin", contentType, bytes);
    }
}