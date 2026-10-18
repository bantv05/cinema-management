package com.example.cinemabooking.common.security;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;

/**
 * Tien ich cho refresh token: sinh chuoi ngau nhien va bam SHA-256.
 * DB chi luu hash, nen neu lo DB thi ke tan cong cung khong dung duoc refresh token.
 */
public final class TokenUtils {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final int REFRESH_TOKEN_BYTES = 32;

    private TokenUtils() {
    }

    /** Chuoi ngau nhien 256 bit, ma hoa Base64 URL-safe (khong padding). */
    public static String generateRefreshToken() {
        byte[] bytes = new byte[REFRESH_TOKEN_BYTES];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    /** SHA-256 dang hex (64 ky tu). */
    public static String sha256Hex(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            // SHA-256 luon co san trong moi JVM chuan
            throw new IllegalStateException("SHA-256 khong kha dung", e);
        }
    }
}
