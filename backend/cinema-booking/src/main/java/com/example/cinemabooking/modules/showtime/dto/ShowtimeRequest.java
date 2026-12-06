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

@Getter
@Setter
@NoArgsConstructor
public class ShowtimeRequest {

    @NotNull(message = "Phim không được để trống")
    private Long movieId;

    @NotNull(message = "Phòng chiếu không được để trống")
    private Long roomId;

    @NotNull(message = "Giờ bắt đầu không được để trống")
    private LocalDateTime startTime;

    @NotNull(message = "Giá cơ bản không được để trống")
    @DecimalMin(value = "0.01", message = "Giá cơ bản phải lớn hơn 0")
    @Digits(integer = 7, fraction = 2, message = "Giá cơ bản tối đa 7 chữ số phần nguyên và 2 chữ số thập phân")
    private BigDecimal basePrice;

    private ShowtimeStatus status;
}
