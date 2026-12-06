package com.example.cinemabooking.modules.booking.repository;

import com.example.cinemabooking.common.enums.BookingStatus;
import com.example.cinemabooking.modules.booking.entity.Booking;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface IBookingRepository extends JpaRepository<Booking, Long>, JpaSpecificationExecutor<Booking> {

    @Override
    @EntityGraph(attributePaths = {"user", "showtime", "showtime.movie", "showtime.room", "showtime.room.cinema"})
    Page<Booking> findAll(Specification<Booking> spec, Pageable pageable);

    @EntityGraph(attributePaths = {"user", "showtime", "showtime.movie", "showtime.room", "showtime.room.cinema"})
    Optional<Booking> findWithDetailsById(Long id);

    @EntityGraph(attributePaths = {"showtime", "showtime.movie", "showtime.room", "showtime.room.cinema"})
    Optional<Booking> findWithDetailsByIdAndUserId(Long id, Long userId);

    @EntityGraph(attributePaths = {"showtime", "showtime.movie", "showtime.room", "showtime.room.cinema"})
    Page<Booking> findByUserId(Long userId, Pageable pageable);

    @EntityGraph(attributePaths = {"showtime", "showtime.movie", "showtime.room", "showtime.room.cinema"})
    Page<Booking> findByUserIdAndStatus(Long userId, BookingStatus status, Pageable pageable);

    boolean existsByBookingCode(String bookingCode);

    boolean existsByUserIdAndShowtimeIdAndStatusAndExpiredAtAfter(Long userId, Long showtimeId,
                                                                  BookingStatus status, LocalDateTime cutoff);

    List<Booking> findByUserIdAndShowtimeIdAndStatus(Long userId, Long showtimeId, BookingStatus status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM Booking b WHERE b.id = :id")
    Optional<Booking> lockById(@Param("id") Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT b FROM Booking b
            WHERE b.status = com.example.cinemabooking.common.enums.BookingStatus.PENDING
              AND b.expiredAt < :cutoff
            """)
    List<Booking> lockOverdue(@Param("cutoff") LocalDateTime cutoff);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT b FROM Booking b
            WHERE b.status = com.example.cinemabooking.common.enums.BookingStatus.PENDING
              AND b.expiredAt < :cutoff
              AND EXISTS (SELECT 1 FROM BookingSeat bs
                          WHERE bs.booking = b AND bs.showtimeSeat.id IN :showtimeSeatIds)
            """)
    List<Booking> lockOverdueBySeats(@Param("showtimeSeatIds") Collection<Long> showtimeSeatIds,
                                     @Param("cutoff") LocalDateTime cutoff);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE Booking b SET b.status = :status WHERE b.id IN :ids")
    int updateStatus(@Param("ids") Collection<Long> ids, @Param("status") BookingStatus status);
}
