package com.example.cinemabooking.modules.booking.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Getter
@NoArgsConstructor
@AllArgsConstructor
public class PaymentUrlResponse {

    private Long paymentId;
    private Long bookingId;
    private String paymentUrl;
    private LocalDateTime expiredAt;

    public PaymentUrlResponse(Long paymentId, String paymentUrl, LocalDateTime expiredAt) {
        this.paymentId = paymentId;
        this.paymentUrl = paymentUrl;
        this.expiredAt = expiredAt;
    }
}
