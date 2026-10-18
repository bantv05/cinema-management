package com.example.cinemabooking.modules.auth.service;

import com.example.cinemabooking.modules.auth.exception.AuthException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimNames;
import org.springframework.security.oauth2.jwt.JwtClaimValidator;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.JwtTimestampValidator;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Set;

/**
 * Verify Google ID token bang JWK cong khai cua Google (RS256):
 * kiem tra chu ky, exp, iss (accounts.google.com) va aud (= GOOGLE_CLIENT_ID).
 * Khong goi endpoint tokeninfo; JWK set duoc Nimbus cache san.
 */
@Slf4j
@Component
public class GoogleTokenVerifier {

    private static final String GOOGLE_JWK_SET_URI = "https://www.googleapis.com/oauth2/v3/certs";
    private static final Set<String> GOOGLE_ISSUERS = Set.of("accounts.google.com", "https://accounts.google.com");

    /** Null neu chua cau hinh GOOGLE_CLIENT_ID -> tinh nang Google login bi tat, app van chay binh thuong. */
    private final NimbusJwtDecoder decoder;

    public GoogleTokenVerifier(@Value("${app.google.client-id:}") String clientId) {
        if (clientId == null || clientId.isBlank()) {
            log.warn("GOOGLE_CLIENT_ID chua duoc cau hinh - POST /auth/google se bi tu choi");
            this.decoder = null;
            return;
        }
        String audience = clientId.trim();
        NimbusJwtDecoder googleDecoder = NimbusJwtDecoder.withJwkSetUri(GOOGLE_JWK_SET_URI).build();
        OAuth2TokenValidator<Jwt> validator = new DelegatingOAuth2TokenValidator<>(
                new JwtTimestampValidator(),
                new JwtClaimValidator<String>(JwtClaimNames.ISS, GOOGLE_ISSUERS::contains),
                new JwtClaimValidator<List<String>>(JwtClaimNames.AUD,
                        aud -> aud != null && aud.contains(audience)));
        googleDecoder.setJwtValidator(validator);
        this.decoder = googleDecoder;
    }

    public GoogleUserInfo verify(String idToken) {
        if (decoder == null) {
            throw new AuthException(HttpStatus.SERVICE_UNAVAILABLE, "Đăng nhập Google chưa được cấu hình");
        }
        Jwt jwt;
        try {
            jwt = decoder.decode(idToken);
        } catch (BadJwtException e) {
            // Sai chu ky, het han, sai issuer/audience, token sai dinh dang
            throw AuthException.unauthorized("Google ID token không hợp lệ hoặc đã hết hạn");
        } catch (JwtException e) {
            // Thuong do khong tai duoc JWK set cua Google (loi mang)
            log.error("Khong the verify Google ID token: {}", e.getMessage());
            throw new AuthException(HttpStatus.SERVICE_UNAVAILABLE, "Không thể xác thực với Google, vui lòng thử lại");
        }

        String email = jwt.getClaimAsString("email");
        if (email == null || email.isBlank() || !isEmailVerified(jwt.getClaims().get("email_verified"))) {
            throw AuthException.unauthorized("Email Google chưa được xác minh");
        }
        return new GoogleUserInfo(
                jwt.getSubject(),
                email.trim().toLowerCase(),
                jwt.getClaimAsString("name"),
                jwt.getClaimAsString("picture"));
    }

    /** Google co the tra email_verified dang boolean hoac chuoi "true". */
    private boolean isEmailVerified(Object value) {
        return Boolean.TRUE.equals(value) || "true".equalsIgnoreCase(String.valueOf(value));
    }

    public record GoogleUserInfo(String googleId, String email, String name, String picture) {
    }
}
