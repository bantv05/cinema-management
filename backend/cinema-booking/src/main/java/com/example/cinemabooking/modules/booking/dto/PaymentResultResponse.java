package com.example.cinemabooking.modules.booking.dto;

import com.example.cinemabooking.common.enums.BookingStatus;
import com.example.cinemabooking.common.enums.PaymentStatus;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
public class PaymentResultResponse {

    private Long bookingId;
    private String bookingCode;
    private Long showtimeId;
    private BookingStatus bookingStatus;
    private PaymentStatus paymentStatus;

    public PaymentResultResponse(Long bookingId, String bookingCode, BookingStatus bookingStatus, PaymentStatus paymentStatus) {
        this.bookingId = bookingId;
        this.bookingCode = bookingCode;
        this.bookingStatus = bookingStatus;
        this.paymentStatus = paymentStatus;
    }
}
