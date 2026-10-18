package com.example.cinemabooking.modules.showtime.dto;

import com.example.cinemabooking.common.enums.ShowtimeSeatStatus;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.math.BigDecimal;

/** Trang thai 1 ghe trong 1 suat chieu. id la showtimeSeatId - dung khi dat ve. */
@Getter
@AllArgsConstructor
public class ShowtimeSeatResponse {

    private Long id;
    private Long seatId;
    private String seatRow;
    private Integer seatColumn;
    private Long seatTypeId;
    private String seatTypeName;
    private String colorCode;
    private BigDecimal price;
    private ShowtimeSeatStatus status;
}
