package com.example.cinemabooking.modules.auth.dto;

import com.example.cinemabooking.common.enums.UserRole;
import com.example.cinemabooking.common.enums.UserStatus;
import lombok.Data;

@Data
public class AdminUserFilter {

    private String search;
    private UserRole role;
    private UserStatus status;
}
