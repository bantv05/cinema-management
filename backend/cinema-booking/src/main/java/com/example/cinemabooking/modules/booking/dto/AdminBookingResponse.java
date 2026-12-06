package com.example.cinemabooking.modules.booking.dto;

import com.example.cinemabooking.common.enums.BookingStatus;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AdminBookingResponse {

    private Long id;
    private String bookingCode;
    private Long userId;
    private String customerName;
    private String customerEmail;
    private String customerPhone;
    private Long showtimeId;
    private String movieTitle;
    private String posterUrl;
    private String cinemaName;
    private String roomName;
    private LocalDateTime startTime;
    private BookingStatus status;
    private BigDecimal totalAmount;
    private LocalDateTime expiredAt;
    private LocalDateTime paidAt;
    private LocalDateTime createdAt;
    private int seatCount;
    private List<String> seatCodes;
}
