package com.example.cinemabooking.modules.booking.dto;

public record VnpayCallbackResult(String rspCode, String message, PaymentResultResponse result) {
}
