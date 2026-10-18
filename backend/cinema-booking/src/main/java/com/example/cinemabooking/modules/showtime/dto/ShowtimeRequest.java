package com.example.cinemabooking.modules.showtime.dto;

import com.example.cinemabooking.common.enums.ShowtimeStatus;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Du lieu client gui len khi tao/sua suat chieu.
 * Khong co endTime: server tu tinh = startTime + thoi luong phim, tranh client gui sai.
 */
@Getter
@Setter
@NoArgsConstructor
public class ShowtimeRequest {

    @NotNull(message = "Phim không được để trống")
    private Long movieId;

    @NotNull(message = "Phòng chiếu không được để trống")
    private Long roomId;

    /** Dinh dang ISO: 2026-10-20T19:30:00. Kiem tra "phai o tuong lai" nam trong Service. */
    @NotNull(message = "Giờ bắt đầu không được để trống")
    private LocalDateTime startTime;

    /**
     * Cot DB: precision 10, scale 2 (toi da 8 chu so phan nguyen). Gioi han 7 chu so de
     * gia ghe = basePrice x priceMultiplier (toi da 10.00) van vua cot showtime_seats.price.
     */
    @NotNull(message = "Giá cơ bản không được để trống")
    @DecimalMin(value = "0.01", message = "Giá cơ bản phải lớn hơn 0")
    @Digits(integer = 7, fraction = 2, message = "Giá cơ bản tối đa 7 chữ số phần nguyên và 2 chữ số thập phân")
    private BigDecimal basePrice;

    /** Bo trong: tao moi mac dinh SCHEDULED, cap nhat thi giu nguyen. */
    private ShowtimeStatus status;
}
