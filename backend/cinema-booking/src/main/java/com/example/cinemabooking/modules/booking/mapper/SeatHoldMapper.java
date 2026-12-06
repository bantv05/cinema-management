package com.example.cinemabooking.modules.booking.mapper;

import com.example.cinemabooking.modules.booking.dto.HeldSeatResponse;
import com.example.cinemabooking.modules.booking.dto.HoldSeatResponse;
import com.example.cinemabooking.modules.cinema.entity.Seat;
import com.example.cinemabooking.modules.showtime.entity.ShowtimeSeat;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Component
public class SeatHoldMapper {

    public HoldSeatResponse toResponse(Long showtimeId, List<ShowtimeSeat> heldSeats, LocalDateTime expiresAt) {
        List<HeldSeatResponse> seats = heldSeats.stream().map(this::toSeatResponse).toList();
        BigDecimal total = heldSeats.stream().map(ShowtimeSeat::getPrice).reduce(BigDecimal.ZERO, BigDecimal::add);
        return new HoldSeatResponse(showtimeId, seats, total, expiresAt);
    }

    private HeldSeatResponse toSeatResponse(ShowtimeSeat showtimeSeat) {
        Seat seat = showtimeSeat.getSeat();
        return new HeldSeatResponse(
                showtimeSeat.getId(),
                seat.getSeatRow(),
                seat.getSeatColumn(),
                seat.getSeatType().getName(),
                showtimeSeat.getPrice());
    }
}
