package com.example.cinemabooking.modules.booking.controller;

import com.example.cinemabooking.common.dto.ApiResponse;
import com.example.cinemabooking.common.dto.PageResponse;
import com.example.cinemabooking.common.exception.BadRequestException;
import com.example.cinemabooking.modules.booking.dto.AdminBookingDetailResponse;
import com.example.cinemabooking.modules.booking.dto.AdminBookingFilter;
import com.example.cinemabooking.modules.booking.dto.AdminBookingResponse;
import com.example.cinemabooking.modules.booking.service.IBookingService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/admin/bookings")
@RequiredArgsConstructor
public class AdminBookingController {

    private static final int MAX_PAGE_SIZE = 50;

    private final IBookingService bookingService;

    // Lấy danh sách tất cả đơn đặt vé cho trang admin
    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<AdminBookingResponse>>> getBookings(
            @ModelAttribute AdminBookingFilter filter,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        if (page < 0 || size < 1 || size > MAX_PAGE_SIZE) {
            throw new BadRequestException("page phải >= 0 và size trong khoảng 1-" + MAX_PAGE_SIZE);
        }
        PageRequest pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        return ResponseEntity.ok(ApiResponse.success(bookingService.getAdminBookings(filter, pageable)));
    }

    // Xem chi tiết đơn đặt vé kèm ghế và thông tin thanh toán
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<AdminBookingDetailResponse>> getBookingDetail(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(bookingService.getAdminBookingDetail(id)));
    }
}
