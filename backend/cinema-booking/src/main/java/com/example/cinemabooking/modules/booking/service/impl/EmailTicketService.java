package com.example.cinemabooking.modules.booking.service.impl;

import com.example.cinemabooking.modules.booking.entity.Booking;
import com.example.cinemabooking.modules.booking.entity.BookingSeat;
import com.example.cinemabooking.modules.booking.repository.IBookingRepository;
import com.example.cinemabooking.modules.booking.repository.IBookingSeatRepository;
import com.example.cinemabooking.service.EmailService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

@Slf4j
@Service
public class EmailTicketService {

    private final IBookingRepository bookingRepository;
    private final IBookingSeatRepository bookingSeatRepository;

    @Autowired
    private EmailService emailService;

    private static final DateTimeFormatter TIME_FORMATTER = DateTimeFormatter.ofPattern("HH:mm - dd/MM/yyyy");
    private static final NumberFormat CURRENCY_FORMAT = NumberFormat.getInstance(new Locale("vi", "VN"));

    public EmailTicketService(IBookingRepository bookingRepository, IBookingSeatRepository bookingSeatRepository) {
        this.bookingRepository = bookingRepository;
        this.bookingSeatRepository = bookingSeatRepository;
    }

    // Chuẩn bị thông tin đơn vé và gọi EmailService gửi mail bất đồng bộ
    @Async
    @Transactional(readOnly = true)
    public void sendTicketConfirmationEmail(Long bookingId, String txnRef) {
        try {
            Booking booking = bookingRepository.findById(bookingId).orElse(null);
            if (booking == null || booking.getUser() == null) {
                return;
            }

            String toEmail = booking.getUser().getEmail();
            if (toEmail == null || toEmail.isBlank()) {
                log.info("Khách hàng không có email, bỏ qua gửi email cho đơn {}", booking.getBookingCode());
                return;
            }

            List<BookingSeat> seats = bookingSeatRepository.findWithSeatByBookingIds(List.of(bookingId));
            String seatListStr = seats.stream()
                    .map(bs -> bs.getShowtimeSeat().getSeat().getSeatRow() + bs.getShowtimeSeat().getSeat().getSeatColumn())
                    .reduce((a, b) -> a + ", " + b)
                    .orElse("Chưa xác định");

            String movieTitle = booking.getShowtime() != null && booking.getShowtime().getMovie() != null
                    ? booking.getShowtime().getMovie().getTitle()
                    : "Phim chiếu rạp";

            String cinemaName = booking.getShowtime() != null && booking.getShowtime().getRoom() != null
                    && booking.getShowtime().getRoom().getCinema() != null
                    ? booking.getShowtime().getRoom().getCinema().getName()
                    : "Cinemê Cinema";

            String roomName = booking.getShowtime() != null && booking.getShowtime().getRoom() != null
                    ? booking.getShowtime().getRoom().getName()
                    : "Phòng chiếu";

            String showtimeStr = booking.getShowtime() != null && booking.getShowtime().getStartTime() != null
                    ? booking.getShowtime().getStartTime().format(TIME_FORMATTER)
                    : "--";

            String totalStr = CURRENCY_FORMAT.format(booking.getTotalAmount() != null ? booking.getTotalAmount() : BigDecimal.ZERO) + " VNĐ";

            String qrPayload = "CINEME:" + booking.getBookingCode() + ":" + (txnRef != null ? txnRef : "");

            if (emailService != null) {
                emailService.sendTicketEmailFull(
                        toEmail,
                        booking.getUser().getFullName(),
                        booking.getBookingCode(),
                        movieTitle,
                        cinemaName,
                        roomName,
                        showtimeStr,
                        seatListStr,
                        totalStr,
                        qrPayload
                );
            }

        } catch (Exception e) {
            log.warn("Không thể gửi email vé cho đơn {}: {}", bookingId, e.getMessage());
        }
    }
}
