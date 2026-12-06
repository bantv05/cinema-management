package com.example.cinemabooking.modules.booking.controller;

import com.example.cinemabooking.common.dto.ApiResponse;
import com.example.cinemabooking.common.dto.PageResponse;
import com.example.cinemabooking.common.enums.BookingStatus;
import com.example.cinemabooking.common.exception.BadRequestException;
import com.example.cinemabooking.modules.booking.dto.BookingResponse;
import com.example.cinemabooking.modules.booking.dto.CreateBookingRequest;
import com.example.cinemabooking.modules.booking.dto.PaymentUrlResponse;
import com.example.cinemabooking.modules.booking.service.IBookingService;
import com.example.cinemabooking.modules.booking.service.IPaymentService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/bookings")
@RequiredArgsConstructor
public class BookingController {

    private static final int MAX_PAGE_SIZE = 50;

    private final IBookingService bookingService;
    private final IPaymentService paymentService;

    // Tạo đơn đặt vé mới
    @PostMapping
    public ResponseEntity<ApiResponse<BookingResponse>> createBooking(@AuthenticationPrincipal Jwt jwt,
                                                                      @Valid @RequestBody CreateBookingRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Tạo đơn đặt vé thành công", bookingService.createBooking(userId(jwt), request)));
    }

    // Lấy danh sách đơn đặt vé của user đang đăng nhập
    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<BookingResponse>>> getMyBookings(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(required = false) BookingStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        if (page < 0 || size < 1 || size > MAX_PAGE_SIZE) {
            throw new BadRequestException("page phải >= 0 và size trong khoảng 1-" + MAX_PAGE_SIZE);
        }
        PageRequest pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        return ResponseEntity.ok(ApiResponse.success(bookingService.getMyBookings(userId(jwt), status, pageable)));
    }

    // Xem chi tiết 1 đơn đặt vé của bản thân
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<BookingResponse>> getMyBooking(@AuthenticationPrincipal Jwt jwt,
                                                                     @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(bookingService.getMyBooking(userId(jwt), id)));
    }

    // Hủy đơn đang chờ thanh toán
    @PostMapping("/{id}/cancel")
    public ResponseEntity<ApiResponse<Void>> cancelBooking(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        bookingService.cancelBooking(userId(jwt), id);
        return ResponseEntity.ok(ApiResponse.success("Đã hủy đơn đặt vé", null));
    }

    // Tạo link thanh toán VNPay cho đơn
    @PostMapping("/{id}/payments/vnpay")
    public ResponseEntity<ApiResponse<PaymentUrlResponse>> payWithVnpay(@AuthenticationPrincipal Jwt jwt,
                                                                       @PathVariable Long id,
                                                                       @RequestParam(required = false) String bankCode,
                                                                       HttpServletRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Tạo link thanh toán thành công",
                paymentService.createVnpayPayment(userId(jwt), id, bankCode, clientIp(request))));
    }

    private Long userId(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }

    private String clientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
