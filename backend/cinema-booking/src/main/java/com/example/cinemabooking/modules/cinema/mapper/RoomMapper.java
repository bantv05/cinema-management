package com.example.cinemabooking.modules.cinema.mapper;

import com.example.cinemabooking.modules.cinema.dto.RoomResponse;
import com.example.cinemabooking.modules.cinema.entity.Room;
import org.springframework.stereotype.Component;

/**
 * Chi map Entity -> Response. Viec gan Cinema va kiem tra so hang/cot can truy van DB
 * nen nam o RoomService, khong dat trong Mapper.
 */
@Component
public class RoomMapper {

    public RoomResponse toResponse(Room room) {
        return new RoomResponse(
                room.getId(),
                room.getCinema().getId(),
                room.getCinema().getName(),
                room.getName(),
                room.getTotalRows(),
                room.getTotalColumns(),
                room.getTotalSeats(),
                room.getStatus());
    }
}
