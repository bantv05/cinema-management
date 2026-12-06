package com.example.cinemabooking.modules.dashboard.service.impl;

import com.example.cinemabooking.common.enums.BookingStatus;
import com.example.cinemabooking.common.enums.ShowtimeStatus;
import com.example.cinemabooking.common.enums.UserRole;
import com.example.cinemabooking.modules.booking.entity.Booking;
import com.example.cinemabooking.modules.dashboard.dto.DailyPointResponse;
import com.example.cinemabooking.modules.dashboard.dto.DashboardRange;
import com.example.cinemabooking.modules.dashboard.dto.DashboardSummaryResponse;
import com.example.cinemabooking.modules.dashboard.dto.RecentActivityResponse;
import com.example.cinemabooking.modules.dashboard.dto.RecentActivityResponse.Type;
import com.example.cinemabooking.modules.dashboard.dto.TopMovieResponse;
import com.example.cinemabooking.modules.dashboard.repository.IDashboardRepository;
import com.example.cinemabooking.modules.dashboard.service.IDashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.NumberFormat;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Stream;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DashboardService implements IDashboardService {

    private static final BookingStatus PAID = BookingStatus.PAID;
    private static final DateTimeFormatter SHOWTIME_FORMAT = DateTimeFormatter.ofPattern("HH:mm dd/MM");

    private final IDashboardRepository dashboardRepository;

    @Override
    public DashboardSummaryResponse getSummary(DashboardRange range) {
        LocalDate today = LocalDate.now();
        LocalDateTime from = range.from(today);
        LocalDateTime to = range.to(today);

        BigDecimal revenue = Objects.requireNonNullElse(dashboardRepository.sumRevenue(PAID, from, to), BigDecimal.ZERO);
        long tickets = dashboardRepository.countTicketsSold(PAID, from, to);
        long users = dashboardRepository.countUsersByRole(UserRole.CUSTOMER);

        long totalSeats = dashboardRepository.countSeatsOfShowtimes(ShowtimeStatus.CANCELLED, from, to);
        long soldSeats = dashboardRepository.countSoldSeatsOfShowtimes(PAID, ShowtimeStatus.CANCELLED, from, to);
        double occupancy = totalSeats == 0 ? 0
                : BigDecimal.valueOf(soldSeats * 100.0 / totalSeats).setScale(1, RoundingMode.HALF_UP).doubleValue();

        return new DashboardSummaryResponse(revenue, tickets, users, occupancy);
    }

    @Override
    public List<DailyPointResponse> getDaily(DashboardRange range) {
        LocalDate today = LocalDate.now();
        LocalDateTime from = range.from(today);
        LocalDateTime to = range.to(today);

        Map<String, BigDecimal> revenue = new LinkedHashMap<>();
        Map<String, Long> tickets = new LinkedHashMap<>();
        if (range.groupByMonth()) {
            for (YearMonth m = YearMonth.from(range.startDate(today)); !m.isAfter(YearMonth.from(today)); m = m.plusMonths(1)) {
                revenue.put(m.toString(), BigDecimal.ZERO);
            }
        } else {
            for (LocalDate d = range.startDate(today); !d.isAfter(today); d = d.plusDays(1)) {
                revenue.put(d.toString(), BigDecimal.ZERO);
            }
        }
        revenue.keySet().forEach(key -> tickets.put(key, 0L));

        for (Object[] row : dashboardRepository.revenueByDay(PAID, from, to)) {
            revenue.merge(bucketKey(row, range), (BigDecimal) row[3], BigDecimal::add);
        }
        for (Object[] row : dashboardRepository.ticketsByDay(PAID, from, to)) {
            tickets.merge(bucketKey(row, range), ((Number) row[3]).longValue(), Long::sum);
        }

        return revenue.entrySet().stream()
                .map(e -> new DailyPointResponse(e.getKey(), e.getValue(), tickets.get(e.getKey())))
                .toList();
    }

    @Override
    public List<TopMovieResponse> getTopMovies(DashboardRange range, int limit) {
        LocalDate today = LocalDate.now();
        return dashboardRepository.topMovies(PAID, range.from(today), range.to(today), PageRequest.of(0, limit));
    }

    @Override
    public List<RecentActivityResponse> getRecentActivities(int limit) {
        Pageable top = PageRequest.of(0, limit);

        Stream<RecentActivityResponse> paid = dashboardRepository.latestPaidBookings(PAID, top).stream()
                .map(b -> new RecentActivityResponse("BOOKING_PAID-" + b.getId(), Type.BOOKING_PAID,
                        "Đơn " + b.getBookingCode() + " đã thanh toán " + formatVnd(b.getTotalAmount())
                                + " - " + b.getUser().getFullName(),
                        b.getPaidAt()));

        Stream<RecentActivityResponse> cancelled = dashboardRepository
                .latestBookingsByStatus(List.of(BookingStatus.CANCELLED, BookingStatus.EXPIRED), top).stream()
                .map(this::toCancelledActivity);

        Stream<RecentActivityResponse> users = dashboardRepository.latestUsers(UserRole.CUSTOMER, top).stream()
                .map(u -> new RecentActivityResponse("USER_REGISTERED-" + u.getId(), Type.USER_REGISTERED,
                        "Khách hàng mới: " + u.getFullName(), u.getCreatedAt()));

        Stream<RecentActivityResponse> showtimes = dashboardRepository.latestShowtimes(top).stream()
                .map(s -> new RecentActivityResponse("SHOWTIME_CREATED-" + s.getId(), Type.SHOWTIME_CREATED,
                        "Thêm suất chiếu " + s.getMovie().getTitle() + " lúc " + s.getStartTime().format(SHOWTIME_FORMAT)
                                + " - " + s.getRoom().getName(),
                        s.getCreatedAt()));

        List<RecentActivityResponse> all = new ArrayList<>();
        Stream.of(paid, cancelled, users, showtimes).flatMap(s -> s).forEach(all::add);
        return all.stream()
                .filter(a -> a.getCreatedAt() != null)
                .sorted(Comparator.comparing(RecentActivityResponse::getCreatedAt).reversed())
                .limit(limit)
                .toList();
    }

    private RecentActivityResponse toCancelledActivity(Booking b) {
        boolean expired = b.getStatus() == BookingStatus.EXPIRED;
        LocalDateTime at = expired && b.getExpiredAt() != null ? b.getExpiredAt() : b.getUpdatedAt();
        String text = "Đơn " + b.getBookingCode() + (expired ? " hết hạn thanh toán" : " đã bị hủy");
        return new RecentActivityResponse("BOOKING_CANCELLED-" + b.getId(), Type.BOOKING_CANCELLED, text, at);
    }

    private String bucketKey(Object[] row, DashboardRange range) {
        int year = ((Number) row[0]).intValue();
        int month = ((Number) row[1]).intValue();
        if (range.groupByMonth()) {
            return YearMonth.of(year, month).toString();
        }
        return LocalDate.of(year, month, ((Number) row[2]).intValue()).toString();
    }

    private String formatVnd(BigDecimal amount) {
        return NumberFormat.getIntegerInstance(Locale.forLanguageTag("vi-VN")).format(amount) + "đ";
    }
}
