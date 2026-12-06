package com.example.cinemabooking.modules.booking.controller;

import com.example.cinemabooking.common.dto.ApiResponse;
import com.example.cinemabooking.common.enums.BookingStatus;
import com.example.cinemabooking.common.exception.BadRequestException;
import com.example.cinemabooking.common.exception.ResourceNotFoundException;
import com.example.cinemabooking.config.VNPayConfig;
import com.example.cinemabooking.modules.booking.dto.*;
import com.example.cinemabooking.modules.booking.service.IBookingService;
import com.example.cinemabooking.modules.booking.service.IPaymentService;
import com.example.cinemabooking.modules.booking.service.ISeatHoldService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Map;

@Slf4j
@RestController
@RequestMapping({"/payments", "/api/v1/payment", "/payment"})
@RequiredArgsConstructor
public class PaymentController {

    private final IPaymentService paymentService;
    private final IBookingService bookingService;
    private final ISeatHoldService seatHoldService;

    // Tạo URL thanh toán VNPay từ bookingId hoặc danh sách ghế đã chọn
    @PostMapping({"/create-vnpay-url", "/vnpay/create", "/vnpay-create"})
    public ResponseEntity<ApiResponse<PaymentUrlResponse>> createVnpayPaymentUrl(
            @AuthenticationPrincipal Jwt jwt,
            @RequestBody CreateVnpayUrlRequest request,
            HttpServletRequest servletRequest) {

        Long effectiveUserId = request.getUserId();
        if (effectiveUserId == null && jwt != null) {
            effectiveUserId = userId(jwt);
        }
        if (effectiveUserId == null) {
            throw new BadRequestException("Thiếu định danh người dùng (userId hoặc token)");
        }

        Long bookingId = request.getBookingId();

        if (bookingId == null) {
            if (request.getShowtimeId() == null || request.getSeatIds() == null || request.getSeatIds().isEmpty()) {
                throw new BadRequestException("Cần cung cấp bookingId hoặc showtimeId kèm danh sách seatIds");
            }

            CreateBookingRequest createBookingReq = new CreateBookingRequest();
            createBookingReq.setShowtimeId(request.getShowtimeId());
            createBookingReq.setShowtimeSeatIds(request.getSeatIds());
            BookingResponse createdBooking = bookingService.createBooking(effectiveUserId, createBookingReq);
            bookingId = createdBooking.getId();
        }

        String ip = VNPayConfig.getIpAddress(servletRequest);
        PaymentUrlResponse response = paymentService.createVnpayPayment(effectiveUserId, bookingId, request.getBankCode(), ip);
        return ResponseEntity.ok(ApiResponse.success("Tạo link thanh toán VNPay thành công", response));
    }

    @PostMapping("/vnpay/create-by-booking")
    public ResponseEntity<ApiResponse<PaymentUrlResponse>> createVnpayPaymentByBooking(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody CreatePaymentRequest request,
            HttpServletRequest servletRequest) {
        String ip = VNPayConfig.getIpAddress(servletRequest);
        return ResponseEntity.ok(ApiResponse.success("Tạo link thanh toán thành công",
                paymentService.createVnpayPayment(userId(jwt), request.getBookingId(), request.getBankCode(), ip)));
    }

    // Xác nhận thanh toán bằng mã QR
    @PostMapping("/qr/confirm")
    public ResponseEntity<ApiResponse<PaymentResultResponse>> confirmQrPayment(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody CreatePaymentRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Xác nhận thanh toán QR thành công",
                paymentService.confirmQrPayment(userId(jwt), request.getBookingId())));
    }

    // Nhận kết quả thanh toán server-to-server từ VNPay (IPN)
    @GetMapping({"/vnpay/ipn", "/vnpay-ipn"})
    public ResponseEntity<Map<String, String>> ipn(@RequestParam Map<String, String> params) {
        VnpayCallbackResult result = paymentService.handleVnpayCallback(params);
        return ResponseEntity.ok(Map.of("RspCode", result.rspCode(), "Message", result.message()));
    }

    // Nhận redirect từ VNPay sau khi khách thanh toán xong và trả kết quả về frontend
    @GetMapping({"/vnpay/return", "/vnpay-return", "/payment-result"})
    public Object returnUrl(
            @RequestParam Map<String, String> params,
            @RequestHeader(value = HttpHeaders.ACCEPT, defaultValue = "") String acceptHeader,
            HttpServletResponse response) throws IOException {

        VnpayCallbackResult callbackResult = paymentService.handleVnpayCallback(params);
        String rspCode = callbackResult.rspCode();
        String vnpResponseCode = params.get("vnp_ResponseCode");
        String txnRef = params.get("vnp_TxnRef");
        String amount = params.get("vnp_Amount");

        boolean isSuccess = "00".equals(vnpResponseCode)
                && ("00".equals(rspCode) || "02".equals(rspCode))
                && callbackResult.result() != null
                && callbackResult.result().getBookingStatus() == BookingStatus.PAID;

        if (acceptHeader.contains("application/json")) {
            if ("97".equals(rspCode)) {
                throw new BadRequestException("Chữ ký thanh toán không hợp lệ");
            }
            if ("01".equals(rspCode)) {
                throw new ResourceNotFoundException("Giao dịch", txnRef);
            }
            if ("04".equals(rspCode)) {
                throw new BadRequestException("Số tiền thanh toán không khớp");
            }
            return ResponseEntity.ok(ApiResponse.success(
                    callbackResult.message() != null ? callbackResult.message() : "Kết quả thanh toán",
                    callbackResult.result()));
        }

        String redirectUrl;
        if (isSuccess) {
            String bookingCode = callbackResult.result() != null ? callbackResult.result().getBookingCode() : "";
            redirectUrl = String.format("http://localhost:3000/payment-result?status=success&bookingCode=%s&txnRef=%s&amount=%s",
                    URLEncoder.encode(bookingCode != null ? bookingCode : "", StandardCharsets.UTF_8),
                    URLEncoder.encode(txnRef != null ? txnRef : "", StandardCharsets.UTF_8),
                    URLEncoder.encode(amount != null ? amount : "", StandardCharsets.UTF_8));
        } else {
            String message = callbackResult.message() != null ? callbackResult.message() : "Giao dịch thanh toán không thành công hoặc bị hủy";
            redirectUrl = String.format("http://localhost:3000/payment-result?status=failed&txnRef=%s&message=%s",
                    URLEncoder.encode(txnRef != null ? txnRef : "", StandardCharsets.UTF_8),
                    URLEncoder.encode(message, StandardCharsets.UTF_8));
        }

        return ResponseEntity.status(HttpStatus.FOUND).location(URI.create(redirectUrl)).build();
    }

    @GetMapping("/{paymentId}/status")
    public ResponseEntity<ApiResponse<PaymentStatusResponse>> getStatus(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long paymentId) {
        return ResponseEntity.ok(ApiResponse.success("Trạng thái thanh toán",
                paymentService.getPaymentStatus(userId(jwt), paymentId)));
    }

    @GetMapping("/booking/{bookingId}/status")
    public ResponseEntity<ApiResponse<PaymentStatusResponse>> getStatusByBooking(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long bookingId) {
        return ResponseEntity.ok(ApiResponse.success("Trạng thái thanh toán",
                paymentService.getPaymentStatusByBookingId(userId(jwt), bookingId)));
    }

    private Long userId(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }
}
