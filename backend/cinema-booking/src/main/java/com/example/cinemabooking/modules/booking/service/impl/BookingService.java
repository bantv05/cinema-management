package com.example.cinemabooking.modules.booking.service.impl;

import com.example.cinemabooking.common.dto.PageResponse;
import com.example.cinemabooking.common.enums.BookingStatus;
import com.example.cinemabooking.common.enums.ShowtimeSeatStatus;
import com.example.cinemabooking.common.enums.ShowtimeStatus;
import com.example.cinemabooking.common.enums.UserStatus;
import com.example.cinemabooking.common.exception.BadRequestException;
import com.example.cinemabooking.common.exception.ResourceNotFoundException;
import com.example.cinemabooking.modules.auth.entity.User;
import com.example.cinemabooking.modules.auth.repository.IUserRepository;
import com.example.cinemabooking.modules.booking.dto.AdminBookingDetailResponse;
import com.example.cinemabooking.modules.booking.dto.AdminBookingFilter;
import com.example.cinemabooking.modules.booking.dto.AdminBookingResponse;
import com.example.cinemabooking.modules.booking.dto.AdminPaymentResponse;
import com.example.cinemabooking.modules.booking.dto.BookingResponse;
import com.example.cinemabooking.modules.booking.dto.BookingSeatResponse;
import com.example.cinemabooking.modules.booking.dto.CreateBookingRequest;
import com.example.cinemabooking.modules.booking.entity.Booking;
import com.example.cinemabooking.modules.booking.entity.BookingSeat;
import com.example.cinemabooking.modules.booking.entity.Ticket;
import com.example.cinemabooking.modules.booking.mapper.BookingMapper;
import com.example.cinemabooking.modules.booking.repository.IBookingRepository;
import com.example.cinemabooking.modules.booking.repository.IBookingSeatRepository;
import com.example.cinemabooking.modules.booking.repository.IPaymentRepository;
import com.example.cinemabooking.modules.booking.repository.ISeatHoldRepository;
import com.example.cinemabooking.modules.booking.repository.ITicketRepository;
import com.example.cinemabooking.modules.booking.service.BookingCodes;
import com.example.cinemabooking.modules.booking.service.IBookingService;
import com.example.cinemabooking.modules.showtime.entity.Showtime;
import com.example.cinemabooking.modules.showtime.entity.ShowtimeSeat;
import com.example.cinemabooking.modules.showtime.repository.IShowtimeRepository;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class BookingService implements IBookingService {

    private final IBookingRepository bookingRepository;
    private final IBookingSeatRepository bookingSeatRepository;
    private final IPaymentRepository paymentRepository;
    private final ITicketRepository ticketRepository;
    private final ISeatHoldRepository seatHoldRepository;
    private final IShowtimeRepository showtimeRepository;
    private final IUserRepository userRepository;
    private final BookingMapper bookingMapper;
    private final com.example.cinemabooking.modules.booking.service.SeatWebSocketPublisher seatWebSocketPublisher;

    @Value("${app.booking.payment-minutes:15}")
    private long paymentMinutes;

    @Value("${app.booking.payment-grace-minutes:5}")
    private long paymentGraceMinutes;

    // Tạo đơn PENDING mà chưa khóa ShowtimeSeat (chỉ chuyển sang BOOKED khi thanh toán xong)
    @Override
    @Transactional
    public BookingResponse createBooking(Long userId, CreateBookingRequest request) {
        User user = findActiveUser(userId);
        Showtime showtime = showtimeRepository.findById(request.getShowtimeId())
                .orElseThrow(() -> new ResourceNotFoundException("Suất chiếu", request.getShowtimeId()));
        LocalDateTime now = LocalDateTime.now();
        if (showtime.getStatus() != ShowtimeStatus.SCHEDULED) {
            throw new BadRequestException("Suất chiếu không mở bán");
        }
        if (!showtime.getStartTime().isAfter(now)) {
            throw new BadRequestException("Suất chiếu đã bắt đầu, không thể đặt vé");
        }

        // Tự hủy đơn PENDING cũ của cùng user trên suất chiếu này để tránh bị kẹt khi chọn lại ghế
        List<Booking> existingPending = bookingRepository.findByUserIdAndShowtimeIdAndStatus(
                user.getId(), showtime.getId(), BookingStatus.PENDING);
        if (!existingPending.isEmpty()) {
            List<Long> oldIds = existingPending.stream().map(Booking::getId).toList();
            paymentRepository.failPendingByBookingIds(oldIds);
            bookingSeatRepository.deleteByBookingIds(oldIds);
            bookingRepository.updateStatus(oldIds, BookingStatus.CANCELLED);
        }

        List<ShowtimeSeat> selectedSeats;
        if (request.getShowtimeSeatIds() != null && !request.getShowtimeSeatIds().isEmpty()) {
            java.util.Set<Long> uniqueIds = new java.util.LinkedHashSet<>(request.getShowtimeSeatIds());
            selectedSeats = seatHoldRepository.findByShowtimeAndIds(showtime.getId(), uniqueIds);
            if (selectedSeats.size() != uniqueIds.size()) {
                throw new BadRequestException("Có ghế không thuộc suất chiếu này");
            }
            String bookedNames = selectedSeats.stream()
                    .filter(ss -> ss.getStatus() == ShowtimeSeatStatus.BOOKED)
                    .map(ss -> ss.getSeat().getSeatRow() + ss.getSeat().getSeatColumn())
                    .collect(Collectors.joining(", "));
            if (!bookedNames.isEmpty()) {
                throw new BadRequestException("Ghế " + bookedNames + " đã được đặt, vui lòng chọn ghế khác");
            }
        } else {
            selectedSeats = seatHoldRepository.findHeldByUser(showtime.getId(), user.getId(), now);
            if (selectedSeats.isEmpty()) {
                throw new BadRequestException("Vui lòng chọn ít nhất 1 ghế để đặt vé");
            }
        }

        BigDecimal total = selectedSeats.stream().map(ShowtimeSeat::getPrice).reduce(BigDecimal.ZERO, BigDecimal::add);
        LocalDateTime expiredAt = now.plusMinutes(paymentMinutes);

        Booking booking = new Booking();
        booking.setBookingCode(generateBookingCode(now));
        booking.setUser(userRepository.getReferenceById(user.getId()));
        booking.setShowtime(showtimeRepository.getReferenceById(showtime.getId()));
        booking.setTotalAmount(total);
        booking.setStatus(BookingStatus.PENDING);
        booking.setExpiredAt(expiredAt);
        bookingRepository.save(booking);

        List<BookingSeat> bookingSeats = selectedSeats.stream().map(ss -> {
            BookingSeat bs = new BookingSeat();
            bs.setBooking(booking);
            bs.setShowtimeSeat(seatHoldRepository.getReferenceById(ss.getId()));
            bs.setPrice(ss.getPrice());
            return bs;
        }).toList();
        bookingSeatRepository.saveAll(bookingSeats);
        bookingRepository.flush();

        return getMyBooking(user.getId(), booking.getId());
    }

    @Override
    public PageResponse<AdminBookingResponse> getAdminBookings(AdminBookingFilter filter, Pageable pageable) {
        Page<Booking> page = bookingRepository.findAll(buildAdminFilter(filter), pageable);
        List<Long> ids = page.getContent().stream().map(Booking::getId).toList();
        if (ids.isEmpty()) {
            return PageResponse.of(page.map(b -> toAdminBookingResponse(b, List.of())));
        }
        List<BookingSeat> allSeats = bookingSeatRepository.findWithSeatByBookingIds(ids);
        Map<Long, List<BookingSeat>> seatsByBooking = allSeats.stream()
                .collect(Collectors.groupingBy(bs -> bs.getBooking().getId()));
        return PageResponse.of(page.map(b -> toAdminBookingResponse(b, seatsByBooking.getOrDefault(b.getId(), List.of()))));
    }

    @Override
    public AdminBookingDetailResponse getAdminBookingDetail(Long bookingId) {
        Booking booking = bookingRepository.findWithDetailsById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Đơn đặt vé", bookingId));
        List<BookingSeat> seats = bookingSeatRepository.findWithSeatByBookingIds(List.of(booking.getId()));
        Map<Long, Ticket> tickets = ticketsOf(seats);

        List<BookingSeatResponse> seatResponses = seats.stream()
                .map(bs -> {
                    var s = bs.getShowtimeSeat().getSeat();
                    Ticket t = tickets.get(bs.getId());
                    return new BookingSeatResponse(
                            bs.getShowtimeSeat().getId(),
                            s.getSeatRow(),
                            s.getSeatColumn(),
                            s.getSeatType().getName(),
                            bs.getPrice(),
                            t != null ? t.getTicketCode() : null,
                            t != null ? t.getIsCheckedIn() : null);
                })
                .toList();

        AdminPaymentResponse paymentResponse = paymentRepository.findTopByBookingIdOrderByCreatedAtDesc(booking.getId())
                .map(p -> new AdminPaymentResponse(
                        p.getId(),
                        p.getAmount(),
                        p.getMethod(),
                        p.getTxnRef(),
                        p.getTransactionId(),
                        p.getStatus(),
                        p.getPaidAt(),
                        p.getCreatedAt()))
                .orElse(null);

        Showtime st = booking.getShowtime();
        User u = booking.getUser();
        return new AdminBookingDetailResponse(
                booking.getId(),
                booking.getBookingCode(),
                u != null ? u.getId() : null,
                u != null ? u.getFullName() : "",
                u != null ? u.getEmail() : "",
                u != null ? u.getPhone() : "",
                st.getId(),
                st.getMovie().getTitle(),
                st.getMovie().getPosterUrl(),
                st.getRoom().getCinema().getName(),
                st.getRoom().getName(),
                st.getStartTime(),
                booking.getStatus(),
                booking.getTotalAmount(),
                booking.getExpiredAt(),
                booking.getPaidAt(),
                booking.getCreatedAt(),
                seatResponses,
                paymentResponse);
    }

    private AdminBookingResponse toAdminBookingResponse(Booking b, List<BookingSeat> seats) {
        Showtime st = b.getShowtime();
        User u = b.getUser();
        List<String> seatCodes = seats.stream()
                .map(bs -> bs.getShowtimeSeat().getSeat().getSeatRow() + bs.getShowtimeSeat().getSeat().getSeatColumn())
                .toList();
        return new AdminBookingResponse(
                b.getId(),
                b.getBookingCode(),
                u != null ? u.getId() : null,
                u != null ? u.getFullName() : "",
                u != null ? u.getEmail() : "",
                u != null ? u.getPhone() : "",
                st.getId(),
                st.getMovie().getTitle(),
                st.getMovie().getPosterUrl(),
                st.getRoom().getCinema().getName(),
                st.getRoom().getName(),
                st.getStartTime(),
                b.getStatus(),
                b.getTotalAmount(),
                b.getExpiredAt(),
                b.getPaidAt(),
                b.getCreatedAt(),
                seatCodes.size(),
                seatCodes);
    }

    private Specification<Booking> buildAdminFilter(AdminBookingFilter filter) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (filter.getStatus() != null) {
                predicates.add(cb.equal(root.get("status"), filter.getStatus()));
            }
            if (filter.getCinemaId() != null) {
                predicates.add(cb.equal(root.get("showtime").get("room").get("cinema").get("id"), filter.getCinemaId()));
            }
            if (filter.getStartDate() != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("createdAt"), filter.getStartDate().atStartOfDay()));
            }
            if (filter.getEndDate() != null) {
                predicates.add(cb.lessThan(root.get("createdAt"), filter.getEndDate().plusDays(1).atStartOfDay()));
            }
            if (filter.getSearch() != null && !filter.getSearch().isBlank()) {
                String pattern = likePattern(filter.getSearch());
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("bookingCode")), pattern, '\\'),
                        cb.like(cb.lower(root.get("user").get("fullName")), pattern, '\\'),
                        cb.like(cb.lower(root.get("user").get("email")), pattern, '\\'),
                        cb.like(cb.lower(root.get("user").get("phone")), pattern, '\\')
                ));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }

    @Override
    public PageResponse<BookingResponse> getMyBookings(Long userId, BookingStatus status, Pageable pageable) {
        Page<Booking> page = status == null
                ? bookingRepository.findByUserId(userId, pageable)
                : bookingRepository.findByUserIdAndStatus(userId, status, pageable);
        return PageResponse.of(toResponses(page));
    }

    @Override
    public BookingResponse getMyBooking(Long userId, Long bookingId) {
        Booking booking = bookingRepository.findWithDetailsByIdAndUserId(bookingId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Đơn đặt vé", bookingId));
        List<BookingSeat> seats = bookingSeatRepository.findWithSeatByBookingIds(List.of(booking.getId()));
        return bookingMapper.toResponse(booking, seats, ticketsOf(seats));
    }

    @Override
    @Transactional
    public void cancelBooking(Long userId, Long bookingId) {
        Booking booking = bookingRepository.lockById(bookingId)
                .filter(b -> b.getUser().getId().equals(userId))
                .orElseThrow(() -> new ResourceNotFoundException("Đơn đặt vé", bookingId));
        if (booking.getStatus() != BookingStatus.PENDING) {
            throw new BadRequestException("Chỉ hủy được đơn đang chờ thanh toán");
        }
        List<Long> ids = List.of(booking.getId());
        seatHoldRepository.releaseForBooking(booking.getId(), userId);
        paymentRepository.failPendingByBookingIds(ids);
        bookingSeatRepository.deleteByBookingIds(ids);
        bookingRepository.updateStatus(ids, BookingStatus.CANCELLED);
    }

    @Override
    @Transactional
    public int expireOverdueBookings() {
        List<Booking> overdue = bookingRepository.lockOverdue(LocalDateTime.now().minusMinutes(paymentGraceMinutes));
        expireBookings(overdue);
        return overdue.size();
    }

    @Override
    @Transactional
    public void expireBookings(Collection<Booking> bookings) {
        if (bookings.isEmpty()) {
            return;
        }
        List<Long> ids = bookings.stream().map(Booking::getId).toList();
        paymentRepository.failPendingByBookingIds(ids);
        bookingSeatRepository.deleteByBookingIds(ids);
        bookingRepository.updateStatus(ids, BookingStatus.EXPIRED);
        log.info("Expired {} booking(s): {}", ids.size(), ids);
    }

    private Page<BookingResponse> toResponses(Page<Booking> page) {
        List<Long> ids = page.getContent().stream().map(Booking::getId).toList();
        if (ids.isEmpty()) {
            return page.map(b -> bookingMapper.toResponse(b, List.of(), Map.of()));
        }
        List<BookingSeat> allSeats = bookingSeatRepository.findWithSeatByBookingIds(ids);
        Map<Long, Ticket> tickets = ticketsOf(allSeats);
        Map<Long, List<BookingSeat>> seatsByBooking = allSeats.stream()
                .collect(Collectors.groupingBy(bs -> bs.getBooking().getId()));
        return page.map(b -> bookingMapper.toResponse(b, seatsByBooking.getOrDefault(b.getId(), List.of()), tickets));
    }

    private Map<Long, Ticket> ticketsOf(List<BookingSeat> seats) {
        if (seats.isEmpty()) {
            return Map.of();
        }
        List<Long> bookingSeatIds = seats.stream().map(BookingSeat::getId).toList();
        return ticketRepository.findByBookingSeatIds(bookingSeatIds).stream()
                .collect(Collectors.toMap(t -> t.getBookingSeat().getId(), Function.identity()));
    }

    private String generateBookingCode(LocalDateTime now) {
        String code;
        do {
            code = BookingCodes.bookingCode(now.toLocalDate());
        } while (bookingRepository.existsByBookingCode(code));
        return code;
    }

    private User findActiveUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", userId));
        if (user.getStatus() != UserStatus.ACTIVE) {
            throw new BadRequestException("Tài khoản đã bị khóa");
        }
        return user;
    }

    private String likePattern(String raw) {
        String escaped = raw.trim().toLowerCase()
                .replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
        return "%" + escaped + "%";
    }
}
