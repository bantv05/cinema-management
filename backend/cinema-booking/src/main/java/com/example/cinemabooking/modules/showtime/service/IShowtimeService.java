package com.example.cinemabooking.modules.showtime.service;

import com.example.cinemabooking.common.dto.PageResponse;
import com.example.cinemabooking.modules.showtime.dto.DailyMovieScheduleResponse;
import com.example.cinemabooking.modules.showtime.dto.ShowtimeFilter;
import com.example.cinemabooking.modules.showtime.dto.ShowtimeRequest;
import com.example.cinemabooking.modules.showtime.dto.ShowtimeResponse;
import com.example.cinemabooking.modules.showtime.dto.ShowtimeSeatMapResponse;
import org.springframework.data.domain.Pageable;

import java.time.LocalDate;
import java.util.List;

public interface IShowtimeService {

    List<ShowtimeResponse> getShowtimesByMovieId(Long movieId, LocalDate date, Long cinemaId);

    List<DailyMovieScheduleResponse> getDailySchedule(LocalDate date, Long cinemaId);

    PageResponse<ShowtimeResponse> getShowtimes(ShowtimeFilter filter, Pageable pageable);

    ShowtimeResponse getShowtimeById(Long id);

    ShowtimeSeatMapResponse getSeatMap(Long showtimeId);

    ShowtimeResponse createShowtime(ShowtimeRequest request);

    ShowtimeResponse updateShowtime(Long id, ShowtimeRequest request);

    void deleteShowtime(Long id);

    int syncFinishedShowtimes();
}
