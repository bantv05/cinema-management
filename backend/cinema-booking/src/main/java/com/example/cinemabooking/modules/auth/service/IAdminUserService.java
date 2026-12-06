package com.example.cinemabooking.modules.auth.service;

import com.example.cinemabooking.common.dto.PageResponse;
import com.example.cinemabooking.common.enums.UserRole;
import com.example.cinemabooking.common.enums.UserStatus;
import com.example.cinemabooking.modules.auth.dto.AdminUserFilter;
import com.example.cinemabooking.modules.auth.dto.AdminUserResponse;
import org.springframework.data.domain.Pageable;

public interface IAdminUserService {

    PageResponse<AdminUserResponse> getUsers(AdminUserFilter filter, Pageable pageable);

    AdminUserResponse getUserById(Long id);

    AdminUserResponse updateUserStatus(Long adminUserId, Long targetUserId, UserStatus status);

    AdminUserResponse updateUserRole(Long adminUserId, Long targetUserId, UserRole role);
}
