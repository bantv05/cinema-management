package com.example.cinemabooking.modules.booking.scheduler;

import com.example.cinemabooking.modules.booking.service.IBookingService;
import com.example.cinemabooking.modules.booking.service.ISeatHoldService;
import com.example.cinemabooking.modules.showtime.service.IShowtimeService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class BookingExpiryScheduler {

    private final IBookingService bookingService;
    private final ISeatHoldService seatHoldService;
    private final IShowtimeService showtimeService;

    // Chạy định kỳ để hủy đơn quá hạn, nhả ghế hết giờ giữ và cập nhật suất đã kết thúc
    @Scheduled(fixedDelayString = "${app.booking.cleanup-interval-ms:60000}",
            initialDelayString = "${app.booking.cleanup-interval-ms:60000}")
    public void releaseExpired() {
        try {
            int bookings = bookingService.expireOverdueBookings();
            int seats = seatHoldService.releaseExpiredHolds();
            int showtimes = showtimeService.syncFinishedShowtimes();
            if (bookings > 0 || seats > 0 || showtimes > 0) {
                log.info("System cleanup: {} booking(s) expired, {} seat(s) released, {} showtime(s) marked finished",
                        bookings, seats, showtimes);
            }
        } catch (RuntimeException e) {
            log.error("System cleanup failed", e);
        }
    }
}
