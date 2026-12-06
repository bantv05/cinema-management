package com.example.cinemabooking.modules.showtime.dto;

import com.example.cinemabooking.common.enums.ShowtimeStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DailyMovieScheduleResponse {

    private Long movieId;
    private String movieTitle;
    private String posterUrl;
    private Integer durationMinutes;
    private String ageRating;
    private String language;
    private String subtitle;
    private List<DailyCinemaScheduleResponse> cinemas;

    @Getter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class DailyCinemaScheduleResponse {
        private Long cinemaId;
        private String cinemaName;
        private String cinemaAddress;
        private List<ShowtimeSlotResponse> showtimes;
    }

    @Getter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ShowtimeSlotResponse {
        private Long id;
        private Long roomId;
        private String roomName;
        private LocalDateTime startTime;
        private LocalDateTime endTime;
        private BigDecimal basePrice;
        private ShowtimeStatus status;
        private long totalSeats;
        private long availableSeats;
    }
}
