package com.example.cinemabooking.modules.dashboard.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.math.BigDecimal;

@Getter
@AllArgsConstructor
public class TopMovieResponse {

    private Long movieId;
    private String title;
    private Long ticketsSold;
    private BigDecimal revenue;
}
