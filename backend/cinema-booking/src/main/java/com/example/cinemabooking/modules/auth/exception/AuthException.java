package com.example.cinemabooking.modules.auth.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;

/**
 * Loi nghiep vu cua module auth kem HTTP status.
 * TAM THOI: nhanh nay chua co common/exception (nam o feature/movie-crud).
 * Sau khi merge, co the thay bang BadRequestException / DuplicateResourceException.
 */
@Getter
public class AuthException extends RuntimeException {

    private final HttpStatus status;

    public AuthException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public static AuthException badRequest(String message) {
        return new AuthException(HttpStatus.BAD_REQUEST, message);
    }

    public static AuthException unauthorized(String message) {
        return new AuthException(HttpStatus.UNAUTHORIZED, message);
    }

    public static AuthException forbidden(String message) {
        return new AuthException(HttpStatus.FORBIDDEN, message);
    }

    public static AuthException conflict(String message) {
        return new AuthException(HttpStatus.CONFLICT, message);
    }
}
