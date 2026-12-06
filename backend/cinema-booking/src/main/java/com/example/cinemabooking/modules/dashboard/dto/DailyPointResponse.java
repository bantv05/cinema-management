package com.example.cinemabooking.modules.dashboard.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.math.BigDecimal;

@Getter
@AllArgsConstructor
public class DailyPointResponse {

    private String date;
    private BigDecimal revenue;
    private long tickets;
}
