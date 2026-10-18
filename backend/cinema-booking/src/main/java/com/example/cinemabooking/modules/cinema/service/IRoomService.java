package com.example.cinemabooking.modules.cinema.service;

import com.example.cinemabooking.modules.cinema.dto.RoomRequest;
import com.example.cinemabooking.modules.cinema.dto.RoomResponse;

import java.util.List;

public interface IRoomService {

    /** cinemaId = null thi lay tat ca phong. */
    List<RoomResponse> getAllRooms(Long cinemaId);

    RoomResponse getRoomById(Long id);

    RoomResponse createRoom(RoomRequest request);

    RoomResponse updateRoom(Long id, RoomRequest request);

    void deleteRoom(Long id);
}
