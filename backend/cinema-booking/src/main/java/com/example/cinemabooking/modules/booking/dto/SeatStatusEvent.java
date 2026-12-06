package com.example.cinemabooking.modules.booking.dto;

import com.example.cinemabooking.common.enums.ShowtimeSeatStatus;
import lombok.*;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SeatStatusEvent {

    public enum EventType {
        SEAT_HELD,
        SEAT_RELEASED,
        SEAT_BOOKED,
        SEAT_EXPIRED,
        SEAT_HOLD_FAILED
    }

    private EventType eventType;
    private Long showtimeId;
    private Long userId;
    private List<SeatItem> seats;
    private LocalDateTime lockExpireAt;
    private LocalDateTime timestamp;

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class SeatItem {
        private Long showtimeSeatId;
        private Long seatId;
        private String seatRow;
        private Integer seatColumn;
        private String seatTypeName;
        private ShowtimeSeatStatus status;
    }
}
