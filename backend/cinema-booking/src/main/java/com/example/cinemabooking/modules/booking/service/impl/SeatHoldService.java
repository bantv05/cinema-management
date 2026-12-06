package com.example.cinemabooking.modules.booking.service.impl;

import com.example.cinemabooking.common.enums.BookingStatus;
import com.example.cinemabooking.common.enums.ShowtimeSeatStatus;
import com.example.cinemabooking.common.enums.ShowtimeStatus;
import com.example.cinemabooking.common.enums.UserStatus;
import com.example.cinemabooking.common.exception.BadRequestException;
import com.example.cinemabooking.common.exception.ResourceNotFoundException;
import com.example.cinemabooking.modules.auth.entity.User;
import com.example.cinemabooking.modules.auth.repository.IUserRepository;
import com.example.cinemabooking.modules.booking.dto.HoldSeatRequest;
import com.example.cinemabooking.modules.booking.dto.HoldSeatResponse;
import com.example.cinemabooking.modules.booking.mapper.SeatHoldMapper;
import com.example.cinemabooking.modules.booking.repository.IBookingRepository;
import com.example.cinemabooking.modules.booking.repository.ISeatHoldRepository;
import com.example.cinemabooking.modules.booking.service.ISeatHoldService;
import com.example.cinemabooking.modules.showtime.entity.Showtime;
import com.example.cinemabooking.modules.showtime.entity.ShowtimeSeat;
import com.example.cinemabooking.modules.showtime.repository.IShowtimeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SeatHoldService implements ISeatHoldService {

    private final ISeatHoldRepository seatHoldRepository;
    private final IBookingRepository bookingRepository;
    private final IShowtimeRepository showtimeRepository;
    private final IUserRepository userRepository;
    private final SeatHoldMapper seatHoldMapper;
    private final com.example.cinemabooking.modules.booking.service.SeatWebSocketPublisher seatWebSocketPublisher;

    @Value("${app.booking.hold-minutes:5}")
    private long holdMinutes;

    @Value("${app.booking.payment-grace-minutes:5}")
    private long paymentGraceMinutes;

    @Override
    @Transactional
    public HoldSeatResponse holdSeats(Long userId, HoldSeatRequest request) {
        User user = findActiveUser(userId);
        Showtime showtime = findShowtime(request.getShowtimeId());
        LocalDateTime now = LocalDateTime.now();
        if (showtime.getStatus() != ShowtimeStatus.SCHEDULED) {
            throw new BadRequestException("Suất chiếu không mở bán");
        }
        if (!showtime.getStartTime().isAfter(now)) {
            throw new BadRequestException("Suất chiếu đã bắt đầu, không thể giữ ghế");
        }

        Set<Long> ids = new LinkedHashSet<>(request.getShowtimeSeatIds());
        List<ShowtimeSeat> seats = seatHoldRepository.findByShowtimeAndIds(showtime.getId(), ids);
        if (seats.size() != ids.size()) {
            throw new BadRequestException("Có ghế không thuộc suất chiếu này");
        }

        String bookedSeats = seats.stream()
                .filter(ss -> ss.getStatus() == ShowtimeSeatStatus.BOOKED)
                .map(ss -> ss.getSeat().getSeatRow() + ss.getSeat().getSeatColumn())
                .collect(Collectors.joining(", "));
        if (!bookedSeats.isEmpty()) {
            throw new BadRequestException("Ghế " + bookedSeats + " đã được đặt, vui lòng chọn ghế khác");
        }

        LocalDateTime expiresAt = now.plusMinutes(holdMinutes);
        return seatHoldMapper.toResponse(showtime.getId(), seats, expiresAt);
    }

    @Override
    @Transactional
    public void releaseSeats(Long userId, Long showtimeId) {
        findShowtime(showtimeId);
        ensureNoPendingBooking(userId, showtimeId, LocalDateTime.now());
        List<ShowtimeSeat> heldSeats = seatHoldRepository.findHeldByUser(showtimeId, userId, LocalDateTime.now());
        seatHoldRepository.releaseByUser(showtimeId, userId);
        if (!heldSeats.isEmpty()) {
            seatWebSocketPublisher.publishSeatReleased(showtimeId, userId, heldSeats);
        }
    }

    @Override
    @Transactional
    public int releaseExpiredHolds() {
        LocalDateTime now = LocalDateTime.now();
        List<ShowtimeSeat> expiredSeats = seatHoldRepository.findExpiredSeats(now);
        int released = seatHoldRepository.releaseExpired(now);
        if (!expiredSeats.isEmpty()) {
            Map<Long, List<ShowtimeSeat>> byShowtime = expiredSeats.stream()
                    .collect(Collectors.groupingBy(ss -> ss.getShowtime().getId()));
            byShowtime.forEach((stId, seats) -> seatWebSocketPublisher.publishSeatExpired(stId, seats));
        }
        return released;
    }

    private void ensureNoPendingBooking(Long userId, Long showtimeId, LocalDateTime now) {
        if (bookingRepository.existsByUserIdAndShowtimeIdAndStatusAndExpiredAtAfter(
                userId, showtimeId, BookingStatus.PENDING, now.minusMinutes(paymentGraceMinutes))) {
            throw new BadRequestException("Bạn đang có đơn chờ thanh toán cho suất chiếu này, hãy thanh toán hoặc hủy đơn trước");
        }
    }

    private String describeUnavailable(List<ShowtimeSeat> seats, LocalDateTime now) {
        return seats.stream()
                .filter(ss -> ss.getStatus() == ShowtimeSeatStatus.BOOKED
                        || (ss.getStatus() == ShowtimeSeatStatus.LOCKED
                            && ss.getLockExpireAt() != null && !ss.getLockExpireAt().isBefore(now)))
                .map(ss -> ss.getSeat().getSeatRow() + ss.getSeat().getSeatColumn())
                .collect(Collectors.joining(", "));
    }

    private User findActiveUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", userId));
        if (user.getStatus() != UserStatus.ACTIVE) {
            throw new BadRequestException("Tài khoản đã bị khóa");
        }
        return user;
    }

    private Showtime findShowtime(Long id) {
        return showtimeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Suất chiếu", id));
    }
}
