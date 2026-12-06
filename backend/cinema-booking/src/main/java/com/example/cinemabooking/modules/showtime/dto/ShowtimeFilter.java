package com.example.cinemabooking.modules.showtime.dto;

import com.example.cinemabooking.common.enums.ShowtimeStatus;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDate;

@Getter
@AllArgsConstructor
public class ShowtimeFilter {

    private Long movieId;
    private Long cinemaId;
    private Long roomId;
    private LocalDate date;
    private LocalDate fromDate;
    private LocalDate toDate;
    private String keyword;
    private String language;
    private ShowtimeStatus status;
}
