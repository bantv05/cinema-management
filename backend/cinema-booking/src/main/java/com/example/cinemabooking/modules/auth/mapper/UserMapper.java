package com.example.cinemabooking.modules.auth.mapper;

import com.example.cinemabooking.modules.auth.dto.UserResponse;
import com.example.cinemabooking.modules.auth.entity.User;
import org.springframework.stereotype.Component;

@Component
public class UserMapper {

    public UserResponse toResponse(User user) {
        return new UserResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getAvatarUrl(),
                user.getProvider(),
                user.getRole());
    }
}
