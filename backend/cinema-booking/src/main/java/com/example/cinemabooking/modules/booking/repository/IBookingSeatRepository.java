package com.example.cinemabooking.modules.booking.repository;

import com.example.cinemabooking.common.enums.BookingStatus;
import com.example.cinemabooking.modules.booking.entity.BookingSeat;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;

@Repository
public interface IBookingSeatRepository extends JpaRepository<BookingSeat, Long> {

    @Query("""
            SELECT bs FROM BookingSeat bs
            JOIN FETCH bs.showtimeSeat ss
            JOIN FETCH ss.seat s
            JOIN FETCH s.seatType
            WHERE bs.booking.id IN :bookingIds
            ORDER BY s.seatRow, s.seatColumn
            """)
    List<BookingSeat> findWithSeatByBookingIds(@Param("bookingIds") Collection<Long> bookingIds);

    long countByBookingId(Long bookingId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("DELETE FROM BookingSeat bs WHERE bs.booking.id IN :bookingIds")
    int deleteByBookingIds(@Param("bookingIds") Collection<Long> bookingIds);

    @Query("""
            SELECT DISTINCT bs.booking.id FROM BookingSeat bs
            WHERE bs.showtimeSeat.id IN :seatIds
              AND bs.booking.id <> :excludeBookingId
              AND bs.booking.status = :status
            """)
    List<Long> findBookingIdsBySeatIdsAndStatusExcluding(
            @Param("seatIds") Collection<Long> seatIds,
            @Param("excludeBookingId") Long excludeBookingId,
            @Param("status") BookingStatus status);
}
