package com.example.cinemabooking.modules.booking.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Getter
@AllArgsConstructor
public class HoldSeatResponse {

    private Long showtimeId;
    private List<HeldSeatResponse> seats;
    private BigDecimal totalAmount;
    private LocalDateTime expiresAt;
}
