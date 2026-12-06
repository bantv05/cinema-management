package com.example.cinemabooking.modules.cinema.mapper;

import com.example.cinemabooking.common.enums.ActiveStatus;
import com.example.cinemabooking.modules.cinema.dto.CinemaRequest;
import com.example.cinemabooking.modules.cinema.dto.CinemaResponse;
import com.example.cinemabooking.modules.cinema.entity.Cinema;
import org.springframework.stereotype.Component;

@Component
public class CinemaMapper {

    public CinemaResponse toResponse(Cinema cinema) {
        return new CinemaResponse(
                cinema.getId(),
                cinema.getName(),
                cinema.getAddress(),
                cinema.getCity(),
                cinema.getHotline(),
                cinema.getStatus(),
                cinema.getLatitude(),
                cinema.getLongitude());
    }

    public Cinema toEntity(CinemaRequest request) {
        Cinema cinema = new Cinema();
        updateEntity(cinema, request);
        if (cinema.getStatus() == null) {
            cinema.setStatus(ActiveStatus.ACTIVE);
        }
        return cinema;
    }

    public void updateEntity(Cinema cinema, CinemaRequest request) {
        cinema.setName(request.getName().trim());
        cinema.setAddress(request.getAddress().trim());
        cinema.setCity(blankToNull(request.getCity()));
        cinema.setHotline(blankToNull(request.getHotline()));
        if (request.getStatus() != null) {
            cinema.setStatus(request.getStatus());
        }
        if (request.getLatitude() != null) {
            cinema.setLatitude(request.getLatitude());
        }
        if (request.getLongitude() != null) {
            cinema.setLongitude(request.getLongitude());
        }
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
