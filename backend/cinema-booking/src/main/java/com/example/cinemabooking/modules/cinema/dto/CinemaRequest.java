package com.example.cinemabooking.modules.cinema.dto;

import com.example.cinemabooking.common.enums.ActiveStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Du lieu client gui len khi tao/sua rap. */
@Getter
@Setter
@NoArgsConstructor
public class CinemaRequest {

    @NotBlank(message = "Tên rạp không được để trống")
    @Size(max = 150, message = "Tên rạp tối đa 150 ký tự")
    private String name;

    @NotBlank(message = "Địa chỉ không được để trống")
    @Size(max = 255, message = "Địa chỉ tối đa 255 ký tự")
    private String address;

    @Size(max = 100, message = "Thành phố tối đa 100 ký tự")
    private String city;

    @Pattern(regexp = "^$|^[0-9+()\\s.-]{6,20}$", message = "Hotline không hợp lệ")
    private String hotline;

    /** Bo trong: tao moi mac dinh ACTIVE, cap nhat thi giu nguyen. */
    private ActiveStatus status;
}
