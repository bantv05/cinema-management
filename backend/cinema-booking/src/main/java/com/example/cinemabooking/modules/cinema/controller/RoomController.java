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

@RestController
@RequestMapping("/rooms")
@RequiredArgsConstructor
public class RoomController {

    private final IRoomService roomService;

    // Lấy danh sách phòng chiếu (có thể lọc theo cinemaId)
    @GetMapping
    public ResponseEntity<ApiResponse<List<RoomResponse>>> getAllRooms(
            @RequestParam(required = false) Long cinemaId) {
        return ResponseEntity.ok(ApiResponse.success(roomService.getAllRooms(cinemaId)));
    }

    // Xem chi tiết 1 phòng chiếu
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<RoomResponse>> getRoomById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(roomService.getRoomById(id)));
    }

    // Thêm phòng chiếu mới
    @PostMapping
    public ResponseEntity<ApiResponse<RoomResponse>> createRoom(@Valid @RequestBody RoomRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Tạo phòng chiếu thành công", roomService.createRoom(request)));
    }

    // Cập nhật thông tin phòng chiếu
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<RoomResponse>> updateRoom(@PathVariable Long id,
                                                                @Valid @RequestBody RoomRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Cập nhật phòng chiếu thành công",
                roomService.updateRoom(id, request)));
    }

    // Xóa phòng chiếu
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteRoom(@PathVariable Long id) {
        roomService.deleteRoom(id);
        return ResponseEntity.ok(ApiResponse.success("Xóa phòng chiếu thành công", null));
    }
}
