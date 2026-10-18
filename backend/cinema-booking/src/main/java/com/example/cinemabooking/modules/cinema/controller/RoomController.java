package com.example.cinemabooking.modules.cinema.controller;

import com.example.cinemabooking.common.dto.ApiResponse;
import com.example.cinemabooking.modules.cinema.dto.RoomRequest;
import com.example.cinemabooking.modules.cinema.dto.RoomResponse;
import com.example.cinemabooking.modules.cinema.service.IRoomService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Toan bo /rooms/** chi ADMIN (cau hinh trong SecurityConfig). */
@RestController
@RequestMapping("/rooms")
@RequiredArgsConstructor
public class RoomController {

    private final IRoomService roomService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<RoomResponse>>> getAllRooms(
            @RequestParam(required = false) Long cinemaId) {
        return ResponseEntity.ok(ApiResponse.success(roomService.getAllRooms(cinemaId)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<RoomResponse>> getRoomById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(roomService.getRoomById(id)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<RoomResponse>> createRoom(@Valid @RequestBody RoomRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Tạo phòng chiếu thành công", roomService.createRoom(request)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<RoomResponse>> updateRoom(@PathVariable Long id,
                                                                @Valid @RequestBody RoomRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Cập nhật phòng chiếu thành công",
                roomService.updateRoom(id, request)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteRoom(@PathVariable Long id) {
        roomService.deleteRoom(id);
        return ResponseEntity.ok(ApiResponse.success("Xóa phòng chiếu thành công", null));
    }
}
