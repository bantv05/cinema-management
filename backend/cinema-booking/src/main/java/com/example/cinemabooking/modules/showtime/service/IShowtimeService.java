package com.example.cinemabooking.modules.showtime.service;

import com.example.cinemabooking.common.dto.PageResponse;
import com.example.cinemabooking.common.enums.ShowtimeStatus;
import com.example.cinemabooking.modules.showtime.dto.ShowtimeRequest;
import com.example.cinemabooking.modules.showtime.dto.ShowtimeResponse;
import com.example.cinemabooking.modules.showtime.dto.ShowtimeSeatMapResponse;
import org.springframework.data.domain.Pageable;

import java.time.LocalDate;

public interface IShowtimeService {

    /** Moi tham so loc deu co the null (= khong loc). */
    PageResponse<ShowtimeResponse> getShowtimes(Long movieId, Long cinemaId, Long roomId, LocalDate date,
                                                ShowtimeStatus status, Pageable pageable);

    ShowtimeResponse getShowtimeById(Long id);

    ShowtimeSeatMapResponse getSeatMap(Long showtimeId);

    ShowtimeResponse createShowtime(ShowtimeRequest request);

    ShowtimeResponse updateShowtime(Long id, ShowtimeRequest request);

    void deleteShowtime(Long id);
}
