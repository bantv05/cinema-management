package com.example.cinemabooking.modules.auth.service.impl;

import com.example.cinemabooking.common.enums.UserProvider;
import com.example.cinemabooking.common.enums.UserRole;
import com.example.cinemabooking.common.enums.UserStatus;
import com.example.cinemabooking.common.security.JwtProperties;
import com.example.cinemabooking.common.security.JwtTokenProvider;
import com.example.cinemabooking.common.security.TokenUtils;
import com.example.cinemabooking.modules.auth.dto.AuthResponse;
import com.example.cinemabooking.modules.auth.dto.GoogleLoginRequest;
import com.example.cinemabooking.modules.auth.dto.LoginRequest;
import com.example.cinemabooking.modules.auth.dto.RefreshTokenRequest;
import com.example.cinemabooking.modules.auth.dto.RegisterRequest;
import com.example.cinemabooking.modules.auth.dto.UserResponse;
import com.example.cinemabooking.modules.auth.entity.RefreshToken;
import com.example.cinemabooking.modules.auth.entity.User;
import com.example.cinemabooking.modules.auth.exception.AuthException;
import com.example.cinemabooking.modules.auth.mapper.UserMapper;
import com.example.cinemabooking.modules.auth.repository.IRefreshTokenRepository;
import com.example.cinemabooking.modules.auth.repository.IUserRepository;
import com.example.cinemabooking.modules.auth.service.GoogleTokenVerifier;
import com.example.cinemabooking.modules.auth.service.GoogleTokenVerifier.GoogleUserInfo;
import com.example.cinemabooking.modules.auth.service.IAuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AuthService implements IAuthService {

    private static final String TOKEN_TYPE = "Bearer";
    private static final String INVALID_CREDENTIALS = "Email hoặc mật khẩu không đúng";
    private static final String INVALID_REFRESH_TOKEN = "Refresh token không hợp lệ hoặc đã hết hạn";

    private final IUserRepository userRepository;
    private final IRefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final JwtProperties jwtProperties;
    private final GoogleTokenVerifier googleTokenVerifier;
    private final UserMapper userMapper;

    @Override
    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = normalizeEmail(request.getEmail());
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw AuthException.conflict("Email đã được sử dụng");
        }
        User user = new User();
        user.setFullName(request.getFullName().trim());
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setPhone(request.getPhone() == null || request.getPhone().isBlank() ? null : request.getPhone().trim());
        user.setProvider(UserProvider.LOCAL);
        user.setRole(UserRole.CUSTOMER);
        user.setStatus(UserStatus.ACTIVE);
        return issueTokens(userRepository.save(user));
    }

    @Override
    @Transactional
    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmailIgnoreCase(normalizeEmail(request.getEmail()))
                .orElseThrow(() -> AuthException.unauthorized(INVALID_CREDENTIALS));
        if (user.getProvider() != UserProvider.LOCAL || user.getPassword() == null
                || !passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw AuthException.unauthorized(INVALID_CREDENTIALS);
        }
        ensureActive(user);
        refreshTokenRepository.deleteExpiredByUserId(user.getId(), LocalDateTime.now());
        return issueTokens(user);
    }

    @Override
    @Transactional
    public AuthResponse loginWithGoogle(GoogleLoginRequest request) {
        GoogleUserInfo info = googleTokenVerifier.verify(request.getIdToken());

        Optional<User> linked = userRepository.findByGoogleId(info.googleId());
        if (linked.isPresent()) {
            User user = linked.get();
            ensureActive(user);
            refreshTokenRepository.deleteExpiredByUserId(user.getId(), LocalDateTime.now());
            return issueTokens(user);
        }

        if (userRepository.existsByEmailIgnoreCase(info.email())) {
            throw AuthException.conflict(
                    "Email này đã được đăng ký bằng mật khẩu. Vui lòng đăng nhập bằng email và mật khẩu");
        }

        User user = new User();
        user.setFullName(info.name() == null || info.name().isBlank() ? info.email() : truncate(info.name(), 100));
        user.setEmail(info.email());
        user.setGoogleId(info.googleId());
        user.setAvatarUrl(info.picture());
        user.setPassword(null);
        user.setProvider(UserProvider.GOOGLE);
        user.setRole(UserRole.CUSTOMER);
        user.setStatus(UserStatus.ACTIVE);
        return issueTokens(userRepository.save(user));
    }

    // Cấp lại cặp token mới theo cơ chế rotation: xóa hash cũ ngay trước khi phát token mới
    @Override
    @Transactional
    public AuthResponse refresh(RefreshTokenRequest request) {
        String tokenHash = TokenUtils.sha256Hex(request.getRefreshToken());
        RefreshToken stored = refreshTokenRepository.findByTokenHashWithUser(tokenHash)
                .orElseThrow(() -> AuthException.unauthorized(INVALID_REFRESH_TOKEN));
        Long userId = stored.getUser().getId();
        LocalDateTime expiryDate = stored.getExpiryDate();

        if (refreshTokenRepository.deleteByTokenHash(tokenHash) == 0) {
            throw AuthException.unauthorized(INVALID_REFRESH_TOKEN);
        }
        if (expiryDate.isBefore(LocalDateTime.now())) {
            throw AuthException.unauthorized(INVALID_REFRESH_TOKEN);
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> AuthException.unauthorized(INVALID_REFRESH_TOKEN));
        ensureActive(user);
        return issueTokens(user);
    }

    @Override
    @Transactional
    public void logout(RefreshTokenRequest request) {
        refreshTokenRepository.deleteByTokenHash(TokenUtils.sha256Hex(request.getRefreshToken()));
    }

    @Override
    public UserResponse getCurrentUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> AuthException.unauthorized("Tài khoản không còn tồn tại"));
        return userMapper.toResponse(user);
    }

    // Chỉ lưu mã băm SHA-256 của refresh token vào DB, trả chuỗi gốc cho client
    private AuthResponse issueTokens(User user) {
        String rawRefreshToken = TokenUtils.generateRefreshToken();
        RefreshToken refreshToken = new RefreshToken();
        refreshToken.setUser(user);
        refreshToken.setTokenHash(TokenUtils.sha256Hex(rawRefreshToken));
        refreshToken.setExpiryDate(LocalDateTime.now().plus(jwtProperties.refreshTokenTtl()));
        refreshTokenRepository.save(refreshToken);

        String accessToken = jwtTokenProvider.generateAccessToken(user.getId(), user.getEmail(), user.getRole().name());
        return new AuthResponse(accessToken, rawRefreshToken, TOKEN_TYPE,
                jwtTokenProvider.getAccessTokenTtlSeconds(), userMapper.toResponse(user));
    }

    private void ensureActive(User user) {
        if (user.getStatus() != UserStatus.ACTIVE) {
            throw AuthException.forbidden("Tài khoản đã bị khóa");
        }
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase();
    }

    private String truncate(String value, int maxLength) {
        String trimmed = value.trim();
        return trimmed.length() <= maxLength ? trimmed : trimmed.substring(0, maxLength);
    }
}
