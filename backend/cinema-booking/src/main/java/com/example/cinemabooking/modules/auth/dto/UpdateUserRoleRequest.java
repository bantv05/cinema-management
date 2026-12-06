package com.example.cinemabooking.modules.auth.dto;

import com.example.cinemabooking.common.enums.UserRole;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class UpdateUserRoleRequest {

    @NotNull(message = "Vai trò không được để trống")
    private UserRole role;
}
