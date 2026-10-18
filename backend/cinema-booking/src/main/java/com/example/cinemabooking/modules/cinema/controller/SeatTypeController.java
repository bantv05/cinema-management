package com.example.cinemabooking.modules.cinema.controller;

import com.example.cinemabooking.common.dto.ApiResponse;
import com.example.cinemabooking.modules.cinema.dto.SeatTypeRequest;
import com.example.cinemabooking.modules.cinema.dto.SeatTypeResponse;
import com.example.cinemabooking.modules.cinema.service.ISeatTypeService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** GET cong khai; POST/PUT/DELETE chi ADMIN (cau hinh trong SecurityConfig). */
@RestController
@RequestMapping("/seat-types")
@RequiredArgsConstructor
public class SeatTypeController {

    private final ISeatTypeService seatTypeService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<SeatTypeResponse>>> getAllSeatTypes() {
        return ResponseEntity.ok(ApiResponse.success(seatTypeService.getAllSeatTypes()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<SeatTypeResponse>> getSeatTypeById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(seatTypeService.getSeatTypeById(id)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<SeatTypeResponse>> createSeatType(@Valid @RequestBody SeatTypeRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Tạo loại ghế thành công", seatTypeService.createSeatType(request)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<SeatTypeResponse>> updateSeatType(@PathVariable Long id,
                                                                        @Valid @RequestBody SeatTypeRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Cập nhật loại ghế thành công",
                seatTypeService.updateSeatType(id, request)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteSeatType(@PathVariable Long id) {
        seatTypeService.deleteSeatType(id);
        return ResponseEntity.ok(ApiResponse.success("Xóa loại ghế thành công", null));
    }
}
