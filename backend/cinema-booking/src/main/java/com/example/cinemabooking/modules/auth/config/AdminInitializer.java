package com.example.cinemabooking.modules.auth.config;

import com.example.cinemabooking.common.enums.UserProvider;
import com.example.cinemabooking.common.enums.UserRole;
import com.example.cinemabooking.common.enums.UserStatus;
import com.example.cinemabooking.modules.auth.entity.User;
import com.example.cinemabooking.modules.auth.repository.IUserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Tao tai khoan ADMIN dau tien tu bien moi truong ADMIN_EMAIL / ADMIN_PASSWORD khi khoi dong.
 * Chi chay khi DB chua co ADMIN nao. Khong bao gio nang quyen 1 tai khoan da ton tai.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class AdminInitializer implements ApplicationRunner {

    private static final int MIN_PASSWORD_LENGTH = 8;

    private final IUserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.admin.email:}")
    private String adminEmail;

    @Value("${app.admin.password:}")
    private String adminPassword;

    @Value("${app.admin.full-name:Administrator}")
    private String adminFullName;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (userRepository.existsByRole(UserRole.ADMIN)) {
            return;
        }
        if (adminEmail.isBlank() || adminPassword.isBlank()) {
            log.warn("Chua co tai khoan ADMIN va thieu ADMIN_EMAIL/ADMIN_PASSWORD - bo qua tao admin");
            return;
        }
        if (adminPassword.length() < MIN_PASSWORD_LENGTH) {
            log.warn("ADMIN_PASSWORD phai co it nhat {} ky tu - bo qua tao admin", MIN_PASSWORD_LENGTH);
            return;
        }
        String email = adminEmail.trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            log.warn("Email ADMIN_EMAIL da thuoc ve 1 tai khoan khac - khong tu nang quyen, bo qua tao admin");
            return;
        }

        User admin = new User();
        admin.setFullName(adminFullName);
        admin.setEmail(email);
        admin.setPassword(passwordEncoder.encode(adminPassword));
        admin.setProvider(UserProvider.LOCAL);
        admin.setRole(UserRole.ADMIN);
        admin.setStatus(UserStatus.ACTIVE);
        userRepository.save(admin);
        log.info("Da tao tai khoan ADMIN dau tien: {}", email);
    }
}
