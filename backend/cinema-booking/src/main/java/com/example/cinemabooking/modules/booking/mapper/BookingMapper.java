package com.example.cinemabooking.modules.booking.mapper;

import com.example.cinemabooking.modules.booking.dto.BookingResponse;
import com.example.cinemabooking.modules.booking.dto.BookingSeatResponse;
import com.example.cinemabooking.modules.booking.entity.Booking;
import com.example.cinemabooking.modules.booking.entity.BookingSeat;
import com.example.cinemabooking.modules.booking.entity.Ticket;
import com.example.cinemabooking.modules.cinema.entity.Seat;
import com.example.cinemabooking.modules.showtime.entity.Showtime;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

@Component
public class BookingMapper {

    public BookingResponse toResponse(Booking booking, List<BookingSeat> bookingSeats, Map<Long, Ticket> tickets) {
        Showtime showtime = booking.getShowtime();
        List<BookingSeatResponse> seats = bookingSeats.stream()
                .map(bs -> toSeatResponse(bs, tickets.get(bs.getId())))
                .toList();
        return new BookingResponse(
                booking.getId(),
                booking.getBookingCode(),
                showtime.getId(),
                showtime.getMovie().getTitle(),
                showtime.getMovie().getPosterUrl(),
                showtime.getRoom().getCinema().getName(),
                showtime.getRoom().getName(),
                showtime.getStartTime(),
                booking.getStatus(),
                booking.getTotalAmount(),
                booking.getExpiredAt(),
                booking.getPaidAt(),
                booking.getCreatedAt(),
                seats);
    }

    private BookingSeatResponse toSeatResponse(BookingSeat bookingSeat, Ticket ticket) {
        Seat seat = bookingSeat.getShowtimeSeat().getSeat();
        return new BookingSeatResponse(
                bookingSeat.getShowtimeSeat().getId(),
                seat.getSeatRow(),
                seat.getSeatColumn(),
                seat.getSeatType().getName(),
                bookingSeat.getPrice(),
                ticket != null ? ticket.getTicketCode() : null,
                ticket != null ? ticket.getIsCheckedIn() : null);
    }
}
