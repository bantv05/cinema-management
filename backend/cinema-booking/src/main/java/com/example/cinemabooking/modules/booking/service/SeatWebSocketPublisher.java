package com.example.cinemabooking.modules.booking.service;

import com.example.cinemabooking.common.enums.ShowtimeSeatStatus;
import com.example.cinemabooking.modules.booking.dto.SeatStatusEvent;
import com.example.cinemabooking.modules.showtime.entity.ShowtimeSeat;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class SeatWebSocketPublisher {

    private final SimpMessagingTemplate messagingTemplate;

    public void publishSeatHeld(Long showtimeId, Long userId, Collection<ShowtimeSeat> seats, LocalDateTime lockExpireAt) {
        publish(SeatStatusEvent.EventType.SEAT_HELD, showtimeId, userId, seats, ShowtimeSeatStatus.LOCKED, lockExpireAt);
    }

    public void publishSeatReleased(Long showtimeId, Long userId, Collection<ShowtimeSeat> seats) {
        publish(SeatStatusEvent.EventType.SEAT_RELEASED, showtimeId, userId, seats, ShowtimeSeatStatus.AVAILABLE, null);
    }

    public void publishSeatBooked(Long showtimeId, Long userId, Collection<ShowtimeSeat> seats) {
        publish(SeatStatusEvent.EventType.SEAT_BOOKED, showtimeId, userId, seats, ShowtimeSeatStatus.BOOKED, null);
    }

    public void publishSeatExpired(Long showtimeId, Collection<ShowtimeSeat> seats) {
        publish(SeatStatusEvent.EventType.SEAT_EXPIRED, showtimeId, null, seats, ShowtimeSeatStatus.AVAILABLE, null);
    }

    private void publish(SeatStatusEvent.EventType eventType, Long showtimeId, Long userId,
                         Collection<ShowtimeSeat> seats, ShowtimeSeatStatus status, LocalDateTime lockExpireAt) {
        if (showtimeId == null || seats == null || seats.isEmpty()) {
            return;
        }

        List<SeatStatusEvent.SeatItem> items = seats.stream().map(ss -> SeatStatusEvent.SeatItem.builder()
                .showtimeSeatId(ss.getId())
                .seatId(ss.getSeat() != null ? ss.getSeat().getId() : null)
                .seatRow(ss.getSeat() != null ? ss.getSeat().getSeatRow() : null)
                .seatColumn(ss.getSeat() != null ? ss.getSeat().getSeatColumn() : null)
                .seatTypeName(ss.getSeat() != null && ss.getSeat().getSeatType() != null ? ss.getSeat().getSeatType().getName() : null)
                .status(status)
                .build()
        ).toList();

        SeatStatusEvent event = SeatStatusEvent.builder()
                .eventType(eventType)
                .showtimeId(showtimeId)
                .userId(userId)
                .seats(items)
                .lockExpireAt(lockExpireAt)
                .timestamp(LocalDateTime.now())
                .build();

        String destination = "/topic/showtime/" + showtimeId + "/seats";
        try {
            messagingTemplate.convertAndSend(destination, event);
            log.info("WebSocket published {} for showtime {}: {} seat(s)", eventType, showtimeId, items.size());
        } catch (Exception e) {
            log.error("Failed to publish WebSocket event to {}", destination, e);
        }
    }
}
