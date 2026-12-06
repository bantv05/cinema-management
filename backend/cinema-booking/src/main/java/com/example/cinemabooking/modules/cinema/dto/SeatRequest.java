package com.example.cinemabooking.modules.cinema.dto;

import com.example.cinemabooking.common.enums.ActiveStatus;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class SeatRequest {

    @NotBlank(message = "Hàng ghế không được để trống")
    private String seatRow;

    @NotNull(message = "Cột ghế không được để trống")
    private Integer seatColumn;

    @Min(value = 1, message = "seatSpan tối thiểu là 1")
    @Max(value = 2, message = "seatSpan tối đa là 2")
    private Integer seatSpan = 1;

    private Long seatTypeId;

    private Boolean isAisle = false;

    private ActiveStatus status = ActiveStatus.ACTIVE;
}
