package com.example.cinemabooking.modules.booking.dto;

import com.example.cinemabooking.common.enums.BookingStatus;
import com.example.cinemabooking.common.enums.PaymentStatus;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.math.BigDecimal;

@Getter
@AllArgsConstructor
public class PaymentStatusResponse {

    private Long paymentId;
    private Long bookingId;
    private PaymentStatus paymentStatus;
    private BookingStatus bookingStatus;
    private BigDecimal amount;
    private String transactionCode;
}
