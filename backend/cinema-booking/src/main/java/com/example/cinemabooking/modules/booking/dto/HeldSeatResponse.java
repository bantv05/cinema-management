package com.example.cinemabooking.modules.booking.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.math.BigDecimal;

@Getter
@AllArgsConstructor
public class HeldSeatResponse {

    private Long showtimeSeatId;
    private String seatRow;
    private Integer seatColumn;
    private String seatTypeName;
    private BigDecimal price;
}
