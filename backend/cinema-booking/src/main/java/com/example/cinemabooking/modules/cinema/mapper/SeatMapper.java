package com.example.cinemabooking.modules.cinema.mapper;

import com.example.cinemabooking.modules.cinema.dto.SeatMapResponse;
import com.example.cinemabooking.modules.cinema.dto.SeatResponse;
import com.example.cinemabooking.modules.cinema.entity.Room;
import com.example.cinemabooking.modules.cinema.entity.Seat;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class SeatMapper {

    public SeatResponse toResponse(Seat seat) {
        Long seatTypeId = null;
        String seatTypeName = null;
        String colorCode = null;
        if (seat.getSeatType() != null) {
            seatTypeId = seat.getSeatType().getId();
            seatTypeName = seat.getSeatType().getName();
            colorCode = seat.getSeatType().getColorCode();
        }
        return new SeatResponse(
                seat.getId(),
                seat.getSeatRow(),
                seat.getSeatColumn(),
                seat.getSeatSpan() != null ? seat.getSeatSpan() : 1,
                seatTypeId,
                seatTypeName,
                colorCode,
                seat.getIsAisle(),
                seat.getStatus()
        );
    }

    public SeatMapResponse toMapResponse(Room room, List<Seat> seats) {
        List<SeatResponse> seatResponses = seats.stream()
                .map(this::toResponse)
                .toList();
        return new SeatMapResponse(
                room.getId(),
                room.getTotalRows(),
                room.getTotalColumns(),
                room.getTotalSeats(),
                seatResponses
        );
    }
}
