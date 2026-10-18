package com.example.cinemabooking.modules.showtime.repository;

import com.example.cinemabooking.common.enums.ShowtimeSeatStatus;
import com.example.cinemabooking.modules.cinema.entity.Seat;
import com.example.cinemabooking.modules.showtime.entity.ShowtimeSeat;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;

@Repository
public interface IShowtimeSeatRepository extends JpaRepository<ShowtimeSeat, Long> {

    /** So do ghe cua suat chieu, lay kem seat + seatType, sap xep theo hang roi cot. */
    @Query("""
            SELECT ss FROM ShowtimeSeat ss
            JOIN FETCH ss.seat s
            JOIN FETCH s.seatType
            WHERE ss.showtime.id = :showtimeId
            ORDER BY s.seatRow, s.seatColumn
            """)
    List<ShowtimeSeat> findSeatMap(@Param("showtimeId") Long showtimeId);

    /** Dem tong ghe va ghe con trong cho nhieu suat trong 1 query: [showtimeId, total, available]. */
    @Query("""
            SELECT ss.showtime.id,
                   COUNT(ss),
                   SUM(CASE WHEN ss.status = com.example.cinemabooking.common.enums.ShowtimeSeatStatus.AVAILABLE
                            THEN 1 ELSE 0 END)
            FROM ShowtimeSeat ss
            WHERE ss.showtime.id IN :showtimeIds
            GROUP BY ss.showtime.id
            """)
    List<Object[]> countSeatsByShowtimeIds(@Param("showtimeIds") Collection<Long> showtimeIds);

    /** Co ghe nao dang bi giu (LOCKED) hoac da ban (BOOKED) khong. */
    boolean existsByShowtimeIdAndStatusNot(Long showtimeId, ShowtimeSeatStatus status);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("DELETE FROM ShowtimeSeat ss WHERE ss.showtime.id = :showtimeId")
    int deleteByShowtimeId(@Param("showtimeId") Long showtimeId);

    /**
     * Ghe vat ly dung de sinh ShowtimeSeat: bo loi di (isAisle) va ghe ngung su dung (INACTIVE).
     * Lay kem seatType de tinh gia. Dat o day vi chi ShowtimeService dung (khong sua module cinema).
     */
    @Query("""
            SELECT s FROM Seat s
            JOIN FETCH s.seatType
            WHERE s.room.id = :roomId
              AND s.isAisle = false
              AND s.status = com.example.cinemabooking.common.enums.ActiveStatus.ACTIVE
            ORDER BY s.seatRow, s.seatColumn
            """)
    List<Seat> findBookableSeatsByRoomId(@Param("roomId") Long roomId);
}
