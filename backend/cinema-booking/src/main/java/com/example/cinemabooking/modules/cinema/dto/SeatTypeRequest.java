package com.example.cinemabooking.modules.cinema.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

/** Du lieu client gui len khi tao/sua loai ghe. */
@Getter
@Setter
@NoArgsConstructor
public class SeatTypeRequest {

    @NotBlank(message = "Tên loại ghế không được để trống")
    @Size(max = 50, message = "Tên loại ghế tối đa 50 ký tự")
    private String name;

    /** He so nhan voi gia co ban cua suat chieu (vd: VIP = 1.3). Cot DB: precision 4, scale 2. */
    @NotNull(message = "Hệ số giá không được để trống")
    @DecimalMin(value = "0.10", message = "Hệ số giá tối thiểu là 0.10")
    @DecimalMax(value = "10.00", message = "Hệ số giá tối đa là 10.00")
    @Digits(integer = 2, fraction = 2, message = "Hệ số giá tối đa 2 chữ số thập phân")
    private BigDecimal priceMultiplier;

    @Pattern(regexp = "^$|^#[0-9A-Fa-f]{6}$", message = "Mã màu phải có dạng #RRGGBB")
    private String colorCode;
}
