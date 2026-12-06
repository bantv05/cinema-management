package com.example.cinemabooking.modules.cinema.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class SeatBatchRequest {

    @Min(value = 1, message = "Số hàng tối thiểu là 1")
    @Max(value = 26, message = "Số hàng tối đa là 26")
    private Integer totalRows;

    @Min(value = 1, message = "Số cột tối thiểu là 1")
    @Max(value = 30, message = "Số cột tối đa là 30")
    private Integer totalColumns;

    @NotNull(message = "Danh sách ghế không được để trống")
    private List<@Valid SeatRequest> seats;
}
