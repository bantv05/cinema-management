package com.example.cinemabooking.modules.showtime.controller;

import com.example.cinemabooking.common.dto.ApiResponse;
import com.example.cinemabooking.common.dto.PageResponse;
import com.example.cinemabooking.common.enums.ShowtimeStatus;
import com.example.cinemabooking.common.exception.BadRequestException;
import com.example.cinemabooking.modules.showtime.dto.ShowtimeRequest;
import com.example.cinemabooking.modules.showtime.dto.ShowtimeResponse;
import com.example.cinemabooking.modules.showtime.dto.ShowtimeSeatMapResponse;
import com.example.cinemabooking.modules.showtime.service.IShowtimeService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

/** GET can dang nhap (deny by default); POST/PUT/DELETE chi ADMIN (cau hinh trong SecurityConfig). */
@RestController
@RequestMapping("/showtimes")
@RequiredArgsConstructor
public class ShowtimeController {

    private static final int MAX_PAGE_SIZE = 100;

    private final IShowtimeService showtimeService;

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<ShowtimeResponse>>> getShowtimes(
            @RequestParam(required = false) Long movieId,
            @RequestParam(required = false) Long cinemaId,
            @RequestParam(required = false) Long roomId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) ShowtimeStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        if (page < 0 || size < 1 || size > MAX_PAGE_SIZE) {
            throw new BadRequestException("page phải >= 0 và size trong khoảng 1-" + MAX_PAGE_SIZE);
        }
        PageRequest pageable = PageRequest.of(page, size, Sort.by("startTime"));
        return ResponseEntity.ok(ApiResponse.success(
                showtimeService.getShowtimes(movieId, cinemaId, roomId, date, status, pageable)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ShowtimeResponse>> getShowtimeById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(showtimeService.getShowtimeById(id)));
    }

    /** So do ghe + trang thai tung ghe cua suat chieu (dung cho man hinh chon ghe). */
    @GetMapping("/{id}/seats")
    public ResponseEntity<ApiResponse<ShowtimeSeatMapResponse>> getSeatMap(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(showtimeService.getSeatMap(id)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ShowtimeResponse>> createShowtime(@Valid @RequestBody ShowtimeRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Tạo suất chiếu thành công", showtimeService.createShowtime(request)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<ShowtimeResponse>> updateShowtime(@PathVariable Long id,
                                                                        @Valid @RequestBody ShowtimeRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Cập nhật suất chiếu thành công",
                showtimeService.updateShowtime(id, request)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteShowtime(@PathVariable Long id) {
        showtimeService.deleteShowtime(id);
        return ResponseEntity.ok(ApiResponse.success("Xóa suất chiếu thành công", null));
    }
}
