package com.example.cinemabooking.modules.booking.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
public class HoldSeatRequest {

    @NotNull(message = "Suất chiếu không được để trống")
    private Long showtimeId;

    @NotEmpty(message = "Phải chọn ít nhất 1 ghế")
    @Size(max = 8, message = "Chỉ được giữ tối đa 8 ghế mỗi lần")
    private List<@NotNull(message = "Mã ghế không được để trống") Long> showtimeSeatIds;
}
