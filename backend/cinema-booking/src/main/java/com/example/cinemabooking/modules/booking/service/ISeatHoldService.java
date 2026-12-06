package com.example.cinemabooking.modules.booking.service;

import com.example.cinemabooking.modules.booking.dto.HoldSeatRequest;
import com.example.cinemabooking.modules.booking.dto.HoldSeatResponse;

public interface ISeatHoldService {

    HoldSeatResponse holdSeats(Long userId, HoldSeatRequest request);

    void releaseSeats(Long userId, Long showtimeId);

    int releaseExpiredHolds();
}
