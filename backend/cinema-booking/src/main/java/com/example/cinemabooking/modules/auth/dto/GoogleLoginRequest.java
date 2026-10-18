package com.example.cinemabooking.modules.auth.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Frontend lay ID token tu Google Identity Services roi gui len day. */
@Getter
@Setter
@NoArgsConstructor
public class GoogleLoginRequest {

    @NotBlank(message = "ID token không được để trống")
    private String idToken;
}
