package com.example.cinemabooking.modules.cinema.controller;

import com.example.cinemabooking.common.dto.ApiResponse;
import com.example.cinemabooking.modules.cinema.dto.SeatBatchRequest;
import com.example.cinemabooking.modules.cinema.dto.SeatMapResponse;
import com.example.cinemabooking.modules.cinema.service.ISeatService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
public class SeatController {

    private final ISeatService seatService;

    // Lấy sơ đồ ghế vật lý của phòng chiếu
    @GetMapping({"/rooms/{roomId}/seats", "/rooms/{roomId}/seat-map"})
    public ResponseEntity<ApiResponse<SeatMapResponse>> getSeats(@PathVariable Long roomId) {
        return ResponseEntity.ok(ApiResponse.success(seatService.getSeatMapByRoomId(roomId)));
    }

    // Lưu lại toàn bộ sơ đồ ghế của phòng sau khi chỉnh sửa
    @PutMapping({"/rooms/{roomId}/seats", "/rooms/{roomId}/seat-map"})
    public ResponseEntity<ApiResponse<SeatMapResponse>> updateSeats(
            @PathVariable Long roomId,
            @Valid @RequestBody SeatBatchRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Cập nhật sơ đồ ghế thành công",
                seatService.updateSeatMap(roomId, request)));
    }
}
