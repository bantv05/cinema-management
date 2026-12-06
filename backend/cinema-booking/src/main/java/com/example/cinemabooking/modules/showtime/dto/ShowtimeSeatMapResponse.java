package com.example.cinemabooking.modules.showtime.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.util.List;

@Getter
@AllArgsConstructor
public class ShowtimeSeatMapResponse {

    private Long showtimeId;
    private Integer totalRows;
    private Integer totalColumns;
    private List<ShowtimeSeatResponse> seats;
}
