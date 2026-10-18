package com.example.cinemabooking.modules.cinema.service;

import com.example.cinemabooking.modules.cinema.dto.SeatTypeRequest;
import com.example.cinemabooking.modules.cinema.dto.SeatTypeResponse;

import java.util.List;

public interface ISeatTypeService {

    List<SeatTypeResponse> getAllSeatTypes();

    SeatTypeResponse getSeatTypeById(Long id);

    SeatTypeResponse createSeatType(SeatTypeRequest request);

    SeatTypeResponse updateSeatType(Long id, SeatTypeRequest request);

    void deleteSeatType(Long id);
}
