package com.example.cinemabooking.modules.booking.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class CreatePaymentRequest {

    @NotNull(message = "Mã đơn đặt vé không được để trống")
    private Long bookingId;

    private String bankCode;
}
