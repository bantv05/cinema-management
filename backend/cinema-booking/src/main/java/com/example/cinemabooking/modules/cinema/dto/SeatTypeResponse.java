package com.example.cinemabooking.modules.cinema.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.math.BigDecimal;

/** Du lieu loai ghe tra ve cho client. */
@Getter
@AllArgsConstructor
public class SeatTypeResponse {

    private Long id;
    private String name;
    private BigDecimal priceMultiplier;
    private String colorCode;
}
