package com.example.cinemabooking.modules.dashboard.repository;

import com.example.cinemabooking.common.enums.BookingStatus;
import com.example.cinemabooking.common.enums.ShowtimeStatus;
import com.example.cinemabooking.common.enums.UserRole;
import com.example.cinemabooking.modules.auth.entity.User;
import com.example.cinemabooking.modules.booking.entity.Booking;
import com.example.cinemabooking.modules.dashboard.dto.TopMovieResponse;
import com.example.cinemabooking.modules.showtime.entity.Showtime;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

@org.springframework.stereotype.Repository
public interface IDashboardRepository extends Repository<Booking, Long> {

    @Query("""
            SELECT SUM(b.totalAmount) FROM Booking b
            WHERE b.status = :paid AND b.paidAt >= :from AND b.paidAt < :to
            """)
    BigDecimal sumRevenue(@Param("paid") BookingStatus paid,
                          @Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    @Query("""
            SELECT COUNT(bs) FROM BookingSeat bs
            WHERE bs.booking.status = :paid AND bs.booking.paidAt >= :from AND bs.booking.paidAt < :to
            """)
    long countTicketsSold(@Param("paid") BookingStatus paid,
                          @Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    @Query("SELECT COUNT(u) FROM User u WHERE u.role = :role")
    long countUsersByRole(@Param("role") UserRole role);

    @Query("""
            SELECT COUNT(ss) FROM ShowtimeSeat ss
            WHERE ss.showtime.status <> :cancelled
              AND ss.showtime.startTime >= :from AND ss.showtime.startTime < :to
            """)
    long countSeatsOfShowtimes(@Param("cancelled") ShowtimeStatus cancelled,
                               @Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    @Query("""
            SELECT COUNT(bs) FROM BookingSeat bs
            WHERE bs.booking.status = :paid
              AND bs.booking.showtime.status <> :cancelled
              AND bs.booking.showtime.startTime >= :from AND bs.booking.showtime.startTime < :to
            """)
    long countSoldSeatsOfShowtimes(@Param("paid") BookingStatus paid, @Param("cancelled") ShowtimeStatus cancelled,
                                   @Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    @Query("""
            SELECT YEAR(b.paidAt), MONTH(b.paidAt), DAY(b.paidAt), SUM(b.totalAmount) FROM Booking b
            WHERE b.status = :paid AND b.paidAt >= :from AND b.paidAt < :to
            GROUP BY YEAR(b.paidAt), MONTH(b.paidAt), DAY(b.paidAt)
            """)
    List<Object[]> revenueByDay(@Param("paid") BookingStatus paid,
                                @Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    @Query("""
            SELECT YEAR(b.paidAt), MONTH(b.paidAt), DAY(b.paidAt), COUNT(bs) FROM BookingSeat bs JOIN bs.booking b
            WHERE b.status = :paid AND b.paidAt >= :from AND b.paidAt < :to
            GROUP BY YEAR(b.paidAt), MONTH(b.paidAt), DAY(b.paidAt)
            """)
    List<Object[]> ticketsByDay(@Param("paid") BookingStatus paid,
                                @Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    @Query("""
            SELECT new com.example.cinemabooking.modules.dashboard.dto.TopMovieResponse(
                   m.id, m.title, COUNT(bs), SUM(bs.price))
            FROM BookingSeat bs JOIN bs.booking b JOIN b.showtime s JOIN s.movie m
            WHERE b.status = :paid AND b.paidAt >= :from AND b.paidAt < :to
            GROUP BY m.id, m.title
            ORDER BY COUNT(bs) DESC, SUM(bs.price) DESC
            """)
    List<TopMovieResponse> topMovies(@Param("paid") BookingStatus paid,
                                     @Param("from") LocalDateTime from, @Param("to") LocalDateTime to,
                                     Pageable pageable);

@Query("SELECT b FROM Booking b JOIN FETCH b.user WHERE b.status = :paid AND b.paidAt IS NOT NULL ORDER BY b.paidAt DESC")
    List<Booking> latestPaidBookings(@Param("paid") BookingStatus paid, Pageable pageable);

    @Query("SELECT b FROM Booking b WHERE b.status IN :statuses ORDER BY b.updatedAt DESC")
    List<Booking> latestBookingsByStatus(@Param("statuses") Collection<BookingStatus> statuses, Pageable pageable);

    @Query("SELECT u FROM User u WHERE u.role = :role ORDER BY u.createdAt DESC")
    List<User> latestUsers(@Param("role") UserRole role, Pageable pageable);

    @Query("SELECT s FROM Showtime s JOIN FETCH s.movie JOIN FETCH s.room ORDER BY s.createdAt DESC")
    List<Showtime> latestShowtimes(Pageable pageable);
}
