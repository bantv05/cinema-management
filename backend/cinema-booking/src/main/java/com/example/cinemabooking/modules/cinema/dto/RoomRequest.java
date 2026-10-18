package com.example.cinemabooking.modules.cinema.dto;

import com.example.cinemabooking.common.enums.RoomStatus;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Du lieu client gui len khi tao/sua phong chieu.
 * Khong co totalSeats: so ghe duoc tinh tu so do ghe, client khong tu gan.
 */
@Getter
@Setter
@NoArgsConstructor
public class RoomRequest {

    @NotNull(message = "Rạp không được để trống")
    private Long cinemaId;

    @NotBlank(message = "Tên phòng không được để trống")
    @Size(max = 50, message = "Tên phòng tối đa 50 ký tự")
    private String name;

    /** Hang ghe dat ten A-Z nen toi da 26 hang. */
    @NotNull(message = "Số hàng không được để trống")
    @Min(value = 1, message = "Số hàng tối thiểu là 1")
    @Max(value = 26, message = "Số hàng tối đa là 26")
    private Integer totalRows;

    @NotNull(message = "Số cột không được để trống")
    @Min(value = 1, message = "Số cột tối thiểu là 1")
    @Max(value = 30, message = "Số cột tối đa là 30")
    private Integer totalColumns;

    /** Bo trong: tao moi mac dinh ACTIVE, cap nhat thi giu nguyen. */
    private RoomStatus status;
}
