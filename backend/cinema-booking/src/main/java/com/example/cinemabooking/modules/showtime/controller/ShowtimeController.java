package com.example.cinemabooking.modules.showtime.controller;

import com.example.cinemabooking.common.dto.ApiResponse;
import com.example.cinemabooking.common.dto.PageResponse;
import com.example.cinemabooking.common.enums.ShowtimeStatus;
import com.example.cinemabooking.common.exception.BadRequestException;
import com.example.cinemabooking.modules.showtime.dto.DailyMovieScheduleResponse;
import com.example.cinemabooking.modules.showtime.dto.ShowtimeFilter;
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
import java.util.List;

@RestController
@RequestMapping("/showtimes")
@RequiredArgsConstructor
public class ShowtimeController {

    private static final int MAX_PAGE_SIZE = 100;

    private final IShowtimeService showtimeService;

    // Lọc danh sách suất chiếu theo nhiều tiêu chí (phim, rạp, phòng, ngày, trạng thái)
    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<ShowtimeResponse>>> getShowtimes(
            @RequestParam(required = false) Long movieId,
            @RequestParam(required = false) Long cinemaId,
            @RequestParam(required = false) Long roomId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String language,
            @RequestParam(required = false) ShowtimeStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        if (page < 0 || size < 1 || size > MAX_PAGE_SIZE) {
            throw new BadRequestException("page phải >= 0 và size trong khoảng 1-" + MAX_PAGE_SIZE);
        }
        if (fromDate != null && toDate != null && fromDate.isAfter(toDate)) {
            throw new BadRequestException("fromDate không được sau toDate");
        }
        if ((keyword != null && keyword.length() > 100) || (language != null && language.length() > 50)) {
            throw new BadRequestException("keyword tối đa 100 ký tự, language tối đa 50 ký tự");
        }
        PageRequest pageable = PageRequest.of(page, size, Sort.by("startTime"));
        ShowtimeFilter filter = new ShowtimeFilter(movieId, cinemaId, roomId, date, fromDate, toDate,
                keyword, language, status);
        return ResponseEntity.ok(ApiResponse.success(showtimeService.getShowtimes(filter, pageable)));
    }

    // Lấy các suất chiếu theo mã phim
    @GetMapping("/movie/{movieId}")
    public ResponseEntity<ApiResponse<List<ShowtimeResponse>>> getShowtimesByMovieId(
            @PathVariable Long movieId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) Long cinemaId) {
        return ResponseEntity.ok(ApiResponse.success(showtimeService.getShowtimesByMovieId(movieId, date, cinemaId)));
    }

    // Lấy lịch chiếu trong ngày gom theo phim và rạp
    @GetMapping("/daily")
    public ResponseEntity<ApiResponse<List<DailyMovieScheduleResponse>>> getDailySchedule(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) Long cinemaId) {
        return ResponseEntity.ok(ApiResponse.success(showtimeService.getDailySchedule(date, cinemaId)));
    }

    // Lấy thông tin chi tiết 1 suất chiếu
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ShowtimeResponse>> getShowtimeById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(showtimeService.getShowtimeById(id)));
    }

    // Lấy sơ đồ ghế và trạng thái trống/đã đặt của suất chiếu
    @GetMapping("/{id}/seats")
    public ResponseEntity<ApiResponse<ShowtimeSeatMapResponse>> getSeatMap(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(showtimeService.getSeatMap(id)));
    }

    // Tạo suất chiếu mới (Admin)
    @PostMapping
    public ResponseEntity<ApiResponse<ShowtimeResponse>> createShowtime(@Valid @RequestBody ShowtimeRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Tạo suất chiếu thành công", showtimeService.createShowtime(request)));
    }

    // Cập nhật thông tin suất chiếu (Admin)
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<ShowtimeResponse>> updateShowtime(@PathVariable Long id,
                                                                        @Valid @RequestBody ShowtimeRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Cập nhật suất chiếu thành công",
                showtimeService.updateShowtime(id, request)));
    }

    // Xóa hoặc hủy suất chiếu (Admin)
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteShowtime(@PathVariable Long id) {
        showtimeService.deleteShowtime(id);
        return ResponseEntity.ok(ApiResponse.success("Xóa suất chiếu thành công", null));
    }
}
