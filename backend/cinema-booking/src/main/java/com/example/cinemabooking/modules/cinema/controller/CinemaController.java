package com.example.cinemabooking.modules.cinema.controller;

import com.example.cinemabooking.common.dto.ApiResponse;
import com.example.cinemabooking.common.enums.ActiveStatus;
import com.example.cinemabooking.modules.cinema.dto.CinemaRequest;
import com.example.cinemabooking.modules.cinema.dto.CinemaResponse;
import com.example.cinemabooking.modules.cinema.service.ICinemaService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/cinemas")
@RequiredArgsConstructor
public class CinemaController {

    private final ICinemaService cinemaService;

    // Lấy danh sách rạp chiếu
    @GetMapping
    public ResponseEntity<ApiResponse<List<CinemaResponse>>> getAllCinemas(
            @RequestParam(required = false) ActiveStatus status) {
        return ResponseEntity.ok(ApiResponse.success(cinemaService.getAllCinemas(status)));
    }

    // Xem chi tiết 1 rạp theo id
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<CinemaResponse>> getCinemaById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(cinemaService.getCinemaById(id)));
    }

    // Thêm rạp chiếu mới
    @PostMapping
    public ResponseEntity<ApiResponse<CinemaResponse>> createCinema(@Valid @RequestBody CinemaRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Tạo rạp thành công", cinemaService.createCinema(request)));
    }

    // Cập nhật thông tin rạp
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<CinemaResponse>> updateCinema(@PathVariable Long id,
                                                                    @Valid @RequestBody CinemaRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Cập nhật rạp thành công",
                cinemaService.updateCinema(id, request)));
    }

    // Xóa rạp chiếu
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteCinema(@PathVariable Long id) {
        cinemaService.deleteCinema(id);
        return ResponseEntity.ok(ApiResponse.success("Xóa rạp thành công", null));
    }
}
