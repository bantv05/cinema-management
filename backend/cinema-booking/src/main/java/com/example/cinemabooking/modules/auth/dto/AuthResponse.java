package com.example.cinemabooking.modules.auth.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

/** Ket qua dang nhap / refresh: cap token moi kem thong tin user. */
@Getter
@AllArgsConstructor
public class AuthResponse {

    private String accessToken;
    private String refreshToken;
    private String tokenType;
    /** So giay access token con hieu luc. */
    private long expiresIn;
    private UserResponse user;
}
