package com.example.cinemabooking.modules.booking.dto;

import com.example.cinemabooking.common.enums.PaymentMethod;
import com.example.cinemabooking.common.enums.PaymentStatus;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AdminPaymentResponse {

    private Long id;
    private BigDecimal amount;
    private PaymentMethod method;
    private String txnRef;
    private String transactionId;
    private PaymentStatus status;
    private LocalDateTime paidAt;
    private LocalDateTime createdAt;
}
