package com.example.cinemabooking.modules.cinema.service;

import com.example.cinemabooking.common.enums.ActiveStatus;
import com.example.cinemabooking.modules.cinema.dto.CinemaRequest;
import com.example.cinemabooking.modules.cinema.dto.CinemaResponse;

import java.util.List;

public interface ICinemaService {

    /** status = null thi lay tat ca. */
    List<CinemaResponse> getAllCinemas(ActiveStatus status);

    CinemaResponse getCinemaById(Long id);

    CinemaResponse createCinema(CinemaRequest request);

    CinemaResponse updateCinema(Long id, CinemaRequest request);

    void deleteCinema(Long id);
}
