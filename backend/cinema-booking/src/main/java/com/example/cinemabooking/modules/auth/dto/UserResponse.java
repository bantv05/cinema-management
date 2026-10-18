package com.example.cinemabooking.modules.auth.dto;

import com.example.cinemabooking.common.enums.UserProvider;
import com.example.cinemabooking.common.enums.UserRole;
import lombok.AllArgsConstructor;
import lombok.Getter;

/** Thong tin user tra ve cho client (khong bao gio co password). */
@Getter
@AllArgsConstructor
public class UserResponse {

    private Long id;
    private String fullName;
    private String email;
    private String phone;
    private String avatarUrl;
    private UserProvider provider;
    private UserRole role;
}
