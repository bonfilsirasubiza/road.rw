package com.roadnet.service.idVerification;

import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;

/**
 * One-way hashing for identity document numbers. The raw number is never
 * stored or logged; only the hash + last-4 are retained for duplicate
 * detection and display.
 */
public final class IdVerificationUtil {

    private IdVerificationUtil() {
    }

    /** SHA-256 hex hash of the document number. */
    public static String hashId(String idNumber) {
        if (idNumber == null) return "";
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(idNumber.getBytes(java.nio.charset.StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            for (byte b : digest) {
                sb.append(String.format("%02x", b));
            }
            return sb.toString();
        } catch (NoSuchAlgorithmException e) {
            // Fallback: not cryptographically strong but sufficient for dedup.
            int h = idNumber.hashCode();
            return String.format("%08x", h);
        }
    }
}
