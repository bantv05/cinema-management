package com.example.cinemabooking.modules.auth.controller;

import com.example.cinemabooking.common.dto.ApiResponse;
import com.example.cinemabooking.common.dto.PageResponse;
import com.example.cinemabooking.common.exception.BadRequestException;
import com.example.cinemabooking.modules.auth.dto.AdminUserFilter;
import com.example.cinemabooking.modules.auth.dto.AdminUserResponse;
import com.example.cinemabooking.modules.auth.dto.UpdateUserRoleRequest;
import com.example.cinemabooking.modules.auth.dto.UpdateUserStatusRequest;
import com.example.cinemabooking.modules.auth.service.IAdminUserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/admin/users")
@RequiredArgsConstructor
public class AdminUserController {

    private static final int MAX_PAGE_SIZE = 50;

    private final IAdminUserService adminUserService;

    // Lấy danh sách người dùng có lọc và phân trang
    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<AdminUserResponse>>> getUsers(
            @ModelAttribute AdminUserFilter filter,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        if (page < 0 || size < 1 || size > MAX_PAGE_SIZE) {
            throw new BadRequestException("page phải >= 0 và size trong khoảng 1-" + MAX_PAGE_SIZE);
        }
        PageRequest pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        return ResponseEntity.ok(ApiResponse.success(adminUserService.getUsers(filter, pageable)));
    }

    // Xem chi tiết 1 người dùng
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<AdminUserResponse>> getUserById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(adminUserService.getUserById(id)));
    }

    // Khóa hoặc mở khóa tài khoản người dùng
    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<AdminUserResponse>> updateStatus(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id,
            @Valid @RequestBody UpdateUserStatusRequest request) {
        Long adminUserId = Long.valueOf(jwt.getSubject());
        AdminUserResponse updated = adminUserService.updateUserStatus(adminUserId, id, request.getStatus());
        String msg = request.getStatus().name().equals("ACTIVE")
                ? "Mở khóa tài khoản thành công"
                : "Đã khóa tài khoản người dùng";
        return ResponseEntity.ok(ApiResponse.success(msg, updated));
    }

    // Đổi quyền (role) của người dùng
    @PatchMapping("/{id}/role")
    public ResponseEntity<ApiResponse<AdminUserResponse>> updateRole(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id,
            @Valid @RequestBody UpdateUserRoleRequest request) {
        Long adminUserId = Long.valueOf(jwt.getSubject());
        AdminUserResponse updated = adminUserService.updateUserRole(adminUserId, id, request.getRole());
        return ResponseEntity.ok(ApiResponse.success("Cập nhật vai trò người dùng thành công", updated));
    }
}
