package com.example.cinemabooking.modules.booking.dto;

import com.example.cinemabooking.common.enums.BookingStatus;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Getter
@AllArgsConstructor
public class BookingResponse {

    private Long id;
    private String bookingCode;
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
    private List<BookingSeatResponse> seats;
}
