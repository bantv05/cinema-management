package com.example.cinemabooking.modules.auth.service.impl;

import com.example.cinemabooking.common.dto.PageResponse;
import com.example.cinemabooking.common.enums.UserRole;
import com.example.cinemabooking.common.enums.UserStatus;
import com.example.cinemabooking.common.exception.BadRequestException;
import com.example.cinemabooking.common.exception.ResourceNotFoundException;
import com.example.cinemabooking.modules.auth.dto.AdminUserFilter;
import com.example.cinemabooking.modules.auth.dto.AdminUserResponse;
import com.example.cinemabooking.modules.auth.entity.User;
import com.example.cinemabooking.modules.auth.repository.IUserRepository;
import com.example.cinemabooking.modules.auth.service.IAdminUserService;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AdminUserService implements IAdminUserService {

    private final IUserRepository userRepository;

    @Override
    public PageResponse<AdminUserResponse> getUsers(AdminUserFilter filter, Pageable pageable) {
        Page<User> page = userRepository.findAll(buildFilter(filter), pageable);
        return PageResponse.of(page.map(this::toResponse));
    }

    @Override
    public AdminUserResponse getUserById(Long id) {
        User user = findUser(id);
        return toResponse(user);
    }

    @Override
    @Transactional
    public AdminUserResponse updateUserStatus(Long adminUserId, Long targetUserId, UserStatus status) {
        if (adminUserId.equals(targetUserId)) {
            throw new BadRequestException("Bạn không thể tự thay đổi trạng thái của chính mình");
        }
        User user = findUser(targetUserId);

        if (user.getRole() == UserRole.ADMIN && status == UserStatus.LOCKED) {
            long activeAdmins = userRepository.countByRoleAndStatus(UserRole.ADMIN, UserStatus.ACTIVE);
            if (activeAdmins <= 1) {
                throw new BadRequestException("Không thể khóa tài khoản Quản trị viên (ADMIN) duy nhất đang hoạt động");
            }
        }

        user.setStatus(status);
        return toResponse(user);
    }

    @Override
    @Transactional
    public AdminUserResponse updateUserRole(Long adminUserId, Long targetUserId, UserRole role) {
        if (adminUserId.equals(targetUserId)) {
            throw new BadRequestException("Bạn không thể tự thay đổi vai trò của chính mình");
        }
        User user = findUser(targetUserId);

        if (user.getRole() == UserRole.ADMIN && role != UserRole.ADMIN) {
            long activeAdmins = userRepository.countByRoleAndStatus(UserRole.ADMIN, UserStatus.ACTIVE);
            if (activeAdmins <= 1) {
                throw new BadRequestException("Không thể hạ quyền Quản trị viên (ADMIN) duy nhất trong hệ thống");
            }
        }

        user.setRole(role);
        return toResponse(user);
    }

    private User findUser(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", id));
    }

    private AdminUserResponse toResponse(User u) {
        return new AdminUserResponse(
                u.getId(),
                u.getFullName(),
                u.getEmail(),
                u.getPhone(),
                u.getAvatarUrl(),
                u.getProvider(),
                u.getRole(),
                u.getStatus(),
                u.getCreatedAt(),
                u.getUpdatedAt()
        );
    }

    private Specification<User> buildFilter(AdminUserFilter filter) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (filter.getRole() != null) {
                predicates.add(cb.equal(root.get("role"), filter.getRole()));
            }
            if (filter.getStatus() != null) {
                predicates.add(cb.equal(root.get("status"), filter.getStatus()));
            }
            if (filter.getSearch() != null && !filter.getSearch().isBlank()) {
                String pattern = likePattern(filter.getSearch());
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("fullName")), pattern, '\\'),
                        cb.like(cb.lower(root.get("email")), pattern, '\\'),
                        cb.like(cb.lower(root.get("phone")), pattern, '\\')
                ));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }

    private String likePattern(String raw) {
        String escaped = raw.trim().toLowerCase()
                .replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
        return "%" + escaped + "%";
    }
}
