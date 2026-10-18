package com.example.cinemabooking.common.security;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.nio.charset.StandardCharsets;
import java.time.Duration;

/**
 * Cau hinh JWT doc tu application.properties (prefix app.jwt).
 * secret lay tu bien moi truong JWT_SECRET - khong bao gio ghi cung trong code.
 * Kiem tra ngay khi khoi dong: thieu hoac qua ngan (< 32 byte, yeu cau toi thieu cua HS256) thi app khong chay.
 */
@ConfigurationProperties(prefix = "app.jwt")
public record JwtProperties(String secret, Duration accessTokenTtl, Duration refreshTokenTtl) {

    private static final int MIN_SECRET_BYTES = 32;

    public JwtProperties {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < MIN_SECRET_BYTES) {
            throw new IllegalStateException(
                    "Bien moi truong JWT_SECRET chua duoc cau hinh hoac ngan hon " + MIN_SECRET_BYTES + " ky tu");
        }
        if (accessTokenTtl == null) {
            accessTokenTtl = Duration.ofMinutes(15);
        }
        if (refreshTokenTtl == null) {
            refreshTokenTtl = Duration.ofDays(7);
        }
    }
}
