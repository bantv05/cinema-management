package com.example.cinemabooking.modules.cinema.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.util.List;

@Getter
@AllArgsConstructor
public class SeatMapResponse {

    private Long roomId;
    private Integer totalRows;
    private Integer totalColumns;
    private Integer totalSeats;
    private List<SeatResponse> seats;
}
