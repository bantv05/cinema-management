package com.example.cinemabooking.modules.booking.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
public class CreateBookingRequest {

    @NotNull(message = "Suất chiếu không được để trống")
    private Long showtimeId;

    @Size(max = 8, message = "Chỉ được chọn tối đa 8 ghế cho mỗi đơn")
    private List<Long> showtimeSeatIds;
}
