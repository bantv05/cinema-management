package com.example.cinemabooking.modules.showtime.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.util.List;

/**
 * So do ghe cua 1 suat chieu. Frontend ve luoi totalRows x totalColumns,
 * o nao khong co trong seats la loi di / o trong.
 */
@Getter
@AllArgsConstructor
public class ShowtimeSeatMapResponse {

    private Long showtimeId;
    private Integer totalRows;
    private Integer totalColumns;
    private List<ShowtimeSeatResponse> seats;
}
