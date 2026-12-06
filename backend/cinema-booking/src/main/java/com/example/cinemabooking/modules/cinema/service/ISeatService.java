package com.example.cinemabooking.modules.cinema.service;

import com.example.cinemabooking.modules.cinema.dto.SeatBatchRequest;
import com.example.cinemabooking.modules.cinema.dto.SeatMapResponse;

public interface ISeatService {

    SeatMapResponse getSeatMapByRoomId(Long roomId);

    SeatMapResponse updateSeatMap(Long roomId, SeatBatchRequest request);
}
