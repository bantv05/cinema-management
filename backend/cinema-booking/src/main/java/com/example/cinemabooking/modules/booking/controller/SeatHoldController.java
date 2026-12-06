package com.example.cinemabooking.modules.booking.controller;

import com.example.cinemabooking.common.dto.ApiResponse;
import com.example.cinemabooking.modules.booking.dto.HoldSeatRequest;
import com.example.cinemabooking.modules.booking.dto.HoldSeatResponse;
import com.example.cinemabooking.modules.booking.service.ISeatHoldService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/bookings/holds")
@RequiredArgsConstructor
public class SeatHoldController {

    private final ISeatHoldService seatHoldService;

    @PostMapping
    public ResponseEntity<ApiResponse<HoldSeatResponse>> holdSeats(@AuthenticationPrincipal Jwt jwt,
                                                                   @Valid @RequestBody HoldSeatRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Giữ ghế thành công",
                seatHoldService.holdSeats(userId(jwt), request)));
    }

    @DeleteMapping("/{showtimeId}")
    public ResponseEntity<ApiResponse<Void>> releaseSeats(@AuthenticationPrincipal Jwt jwt,
                                                          @PathVariable Long showtimeId) {
        seatHoldService.releaseSeats(userId(jwt), showtimeId);
        return ResponseEntity.ok(ApiResponse.success("Đã bỏ giữ ghế", null));
    }

    private Long userId(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }
}
