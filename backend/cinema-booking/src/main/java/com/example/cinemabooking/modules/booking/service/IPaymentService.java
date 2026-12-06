package com.example.cinemabooking.modules.booking.service;

import com.example.cinemabooking.modules.booking.dto.PaymentStatusResponse;
import com.example.cinemabooking.modules.booking.dto.PaymentUrlResponse;
import com.example.cinemabooking.modules.booking.dto.VnpayCallbackResult;

import java.util.Map;

public interface IPaymentService {

    PaymentUrlResponse createVnpayPayment(Long userId, Long bookingId, String bankCode, String ipAddress);

    PaymentUrlResponse createVnpayPayment(Long userId, Long bookingId, String ipAddress);

    VnpayCallbackResult handleVnpayCallback(Map<String, String> params);

    PaymentStatusResponse getPaymentStatus(Long userId, Long paymentId);

    PaymentStatusResponse getPaymentStatusByBookingId(Long userId, Long bookingId);

    com.example.cinemabooking.modules.booking.dto.PaymentResultResponse confirmQrPayment(Long userId, Long bookingId);
}
