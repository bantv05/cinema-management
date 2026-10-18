package com.example.cinemabooking.modules.cinema.mapper;

import com.example.cinemabooking.modules.cinema.dto.SeatTypeRequest;
import com.example.cinemabooking.modules.cinema.dto.SeatTypeResponse;
import com.example.cinemabooking.modules.cinema.entity.SeatType;
import org.springframework.stereotype.Component;

@Component
public class SeatTypeMapper {

    public SeatTypeResponse toResponse(SeatType seatType) {
        return new SeatTypeResponse(
                seatType.getId(),
                seatType.getName(),
                seatType.getPriceMultiplier(),
                seatType.getColorCode());
    }

    public SeatType toEntity(SeatTypeRequest request) {
        SeatType seatType = new SeatType();
        updateEntity(seatType, request);
        return seatType;
    }

    public void updateEntity(SeatType seatType, SeatTypeRequest request) {
        seatType.setName(request.getName().trim());
        seatType.setPriceMultiplier(request.getPriceMultiplier());
        String color = request.getColorCode();
        seatType.setColorCode(color == null || color.isBlank() ? null : color.trim().toUpperCase());
    }
}
