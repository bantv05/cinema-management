package com.example.cinemabooking.modules.auth.service;

import com.example.cinemabooking.modules.auth.dto.AuthResponse;
import com.example.cinemabooking.modules.auth.dto.GoogleLoginRequest;
import com.example.cinemabooking.modules.auth.dto.LoginRequest;
import com.example.cinemabooking.modules.auth.dto.RefreshTokenRequest;
import com.example.cinemabooking.modules.auth.dto.RegisterRequest;
import com.example.cinemabooking.modules.auth.dto.UserResponse;

public interface IAuthService {

    AuthResponse register(RegisterRequest request);

    AuthResponse login(LoginRequest request);

    AuthResponse loginWithGoogle(GoogleLoginRequest request);

    AuthResponse refresh(RefreshTokenRequest request);

    void logout(RefreshTokenRequest request);

    UserResponse getCurrentUser(Long userId);
}
