package com.example.cinemabooking.modules.dashboard.controller;

import com.example.cinemabooking.common.dto.ApiResponse;
import com.example.cinemabooking.common.exception.BadRequestException;
import com.example.cinemabooking.modules.dashboard.dto.DailyPointResponse;
import com.example.cinemabooking.modules.dashboard.dto.DashboardRange;
import com.example.cinemabooking.modules.dashboard.dto.DashboardSummaryResponse;
import com.example.cinemabooking.modules.dashboard.dto.RecentActivityResponse;
import com.example.cinemabooking.modules.dashboard.dto.TopMovieResponse;
import com.example.cinemabooking.modules.dashboard.service.IDashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/admin/dashboard")
@RequiredArgsConstructor
public class DashboardController {

    private static final int MAX_LIMIT = 20;

    private final IDashboardService dashboardService;

    // Lấy số liệu tổng quan dashboard (doanh thu, số vé, đơn hàng)
    @GetMapping("/summary")
    public ResponseEntity<ApiResponse<DashboardSummaryResponse>> getSummary(
            @RequestParam(defaultValue = "7d") String range) {
        return ResponseEntity.ok(ApiResponse.success(dashboardService.getSummary(DashboardRange.fromValue(range))));
    }

    // Lấy dữ liệu doanh thu theo từng ngày để vẽ biểu đồ
    @GetMapping("/daily")
    public ResponseEntity<ApiResponse<List<DailyPointResponse>>> getDaily(
            @RequestParam(defaultValue = "7d") String range) {
        return ResponseEntity.ok(ApiResponse.success(dashboardService.getDaily(DashboardRange.fromValue(range))));
    }

    // Lấy danh sách phim có doanh thu cao nhất
    @GetMapping("/top-movies")
    public ResponseEntity<ApiResponse<List<TopMovieResponse>>> getTopMovies(
            @RequestParam(defaultValue = "7d") String range,
            @RequestParam(defaultValue = "5") int limit) {
        return ResponseEntity.ok(ApiResponse.success(
                dashboardService.getTopMovies(DashboardRange.fromValue(range), checkLimit(limit))));
    }

    // Lấy các hoạt động đặt vé gần đây
    @GetMapping("/recent-activities")
    public ResponseEntity<ApiResponse<List<RecentActivityResponse>>> getRecentActivities(
            @RequestParam(defaultValue = "8") int limit) {
        return ResponseEntity.ok(ApiResponse.success(dashboardService.getRecentActivities(checkLimit(limit))));
    }

    private int checkLimit(int limit) {
        if (limit < 1 || limit > MAX_LIMIT) {
            throw new BadRequestException("limit phải trong khoảng 1-" + MAX_LIMIT);
        }
        return limit;
    }
}
