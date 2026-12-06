package com.example.cinemabooking.modules.booking.repository;

import com.example.cinemabooking.modules.auth.entity.User;
import com.example.cinemabooking.modules.showtime.entity.ShowtimeSeat;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

@Repository
public interface ISeatHoldRepository extends JpaRepository<ShowtimeSeat, Long> {

    // Khóa các ghế theo id tăng dần để tránh deadlock khi nhiều giao dịch xác nhận cùng lúc
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT ss FROM ShowtimeSeat ss
            JOIN FETCH ss.seat s
            JOIN FETCH s.seatType
            WHERE ss.id IN :ids
            ORDER BY ss.id ASC
            """)
    List<ShowtimeSeat> lockByIds(@Param("ids") Collection<Long> ids);

    @Query("""
            SELECT ss FROM ShowtimeSeat ss
            JOIN FETCH ss.seat s
            JOIN FETCH s.seatType
            WHERE ss.showtime.id = :showtimeId AND ss.id IN :ids
            ORDER BY s.seatRow, s.seatColumn
            """)
    List<ShowtimeSeat> findByShowtimeAndIds(@Param("showtimeId") Long showtimeId,
                                            @Param("ids") Collection<Long> ids);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            UPDATE ShowtimeSeat ss
            SET ss.status = com.example.cinemabooking.common.enums.ShowtimeSeatStatus.LOCKED,
                ss.lockedByUser = :user,
                ss.lockedAt = :now,
                ss.lockExpireAt = :expiresAt
            WHERE ss.showtime.id = :showtimeId
              AND ss.id IN :ids
              AND (ss.status = com.example.cinemabooking.common.enums.ShowtimeSeatStatus.AVAILABLE
                   OR (ss.status = com.example.cinemabooking.common.enums.ShowtimeSeatStatus.LOCKED
                       AND ss.lockExpireAt < :now))
            """)
    int holdSeats(@Param("showtimeId") Long showtimeId,
                  @Param("ids") Collection<Long> ids,
                  @Param("user") User user,
                  @Param("now") LocalDateTime now,
                  @Param("expiresAt") LocalDateTime expiresAt);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            UPDATE ShowtimeSeat ss
            SET ss.status = com.example.cinemabooking.common.enums.ShowtimeSeatStatus.AVAILABLE,
                ss.lockedByUser = null,
                ss.lockedAt = null,
                ss.lockExpireAt = null
            WHERE ss.showtime.id = :showtimeId
              AND ss.status = com.example.cinemabooking.common.enums.ShowtimeSeatStatus.LOCKED
              AND ss.lockedByUser.id = :userId
            """)
    int releaseByUser(@Param("showtimeId") Long showtimeId, @Param("userId") Long userId);

    @Query("""
            SELECT ss FROM ShowtimeSeat ss
            JOIN FETCH ss.seat s
            JOIN FETCH s.seatType
            WHERE ss.showtime.id = :showtimeId
              AND ss.status = com.example.cinemabooking.common.enums.ShowtimeSeatStatus.LOCKED
              AND ss.lockedByUser.id = :userId
              AND ss.lockExpireAt > :now
            ORDER BY s.seatRow, s.seatColumn
            """)
    List<ShowtimeSeat> findHeldByUser(@Param("showtimeId") Long showtimeId,
                                      @Param("userId") Long userId,
                                      @Param("now") LocalDateTime now);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            UPDATE ShowtimeSeat ss
            SET ss.lockExpireAt = :lockUntil
            WHERE ss.id IN :ids
              AND ss.status = com.example.cinemabooking.common.enums.ShowtimeSeatStatus.LOCKED
              AND ss.lockedByUser.id = :userId
              AND ss.lockExpireAt > :now
            """)
    int extendHold(@Param("ids") Collection<Long> ids,
                   @Param("userId") Long userId,
                   @Param("now") LocalDateTime now,
                   @Param("lockUntil") LocalDateTime lockUntil);

    @Query("""
            SELECT COUNT(ss) FROM ShowtimeSeat ss
            WHERE ss.status = com.example.cinemabooking.common.enums.ShowtimeSeatStatus.LOCKED
              AND ss.lockedByUser.id = :userId
              AND ss.id IN (SELECT bs.showtimeSeat.id FROM BookingSeat bs WHERE bs.booking.id = :bookingId)
            """)
    long countLockedForBooking(@Param("bookingId") Long bookingId, @Param("userId") Long userId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            UPDATE ShowtimeSeat ss
            SET ss.status = com.example.cinemabooking.common.enums.ShowtimeSeatStatus.BOOKED,
                ss.lockExpireAt = null
            WHERE ss.status = com.example.cinemabooking.common.enums.ShowtimeSeatStatus.LOCKED
              AND ss.lockedByUser.id = :userId
              AND ss.id IN (SELECT bs.showtimeSeat.id FROM BookingSeat bs WHERE bs.booking.id = :bookingId)
            """)
    int markBookedForBooking(@Param("bookingId") Long bookingId, @Param("userId") Long userId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            UPDATE ShowtimeSeat ss
            SET ss.status = com.example.cinemabooking.common.enums.ShowtimeSeatStatus.AVAILABLE,
                ss.lockedByUser = null,
                ss.lockedAt = null,
                ss.lockExpireAt = null
            WHERE ss.status = com.example.cinemabooking.common.enums.ShowtimeSeatStatus.LOCKED
              AND ss.lockedByUser.id = :userId
              AND ss.id IN (SELECT bs.showtimeSeat.id FROM BookingSeat bs WHERE bs.booking.id = :bookingId)
            """)
    int releaseForBooking(@Param("bookingId") Long bookingId, @Param("userId") Long userId);

    @Query("""
            SELECT ss FROM ShowtimeSeat ss
            JOIN FETCH ss.seat s
            JOIN FETCH s.seatType
            WHERE ss.status = com.example.cinemabooking.common.enums.ShowtimeSeatStatus.LOCKED
              AND ss.lockExpireAt < :now
            """)
    List<ShowtimeSeat> findExpiredSeats(@Param("now") LocalDateTime now);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            UPDATE ShowtimeSeat ss
            SET ss.status = com.example.cinemabooking.common.enums.ShowtimeSeatStatus.AVAILABLE,
                ss.lockedByUser = null,
                ss.lockedAt = null,
                ss.lockExpireAt = null
            WHERE ss.status = com.example.cinemabooking.common.enums.ShowtimeSeatStatus.LOCKED
              AND ss.lockExpireAt < :now
            """)
    int releaseExpired(@Param("now") LocalDateTime now);
}
