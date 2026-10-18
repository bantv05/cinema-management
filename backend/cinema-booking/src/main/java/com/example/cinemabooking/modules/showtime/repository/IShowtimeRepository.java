package com.example.cinemabooking.modules.showtime.repository;

import com.example.cinemabooking.modules.cinema.entity.Room;
import com.example.cinemabooking.modules.showtime.entity.Showtime;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Optional;

@Repository
public interface IShowtimeRepository extends JpaRepository<Showtime, Long>, JpaSpecificationExecutor<Showtime> {

    /** Lay kem movie, room, cinema trong 1 query de tranh N+1 khi map ra ShowtimeResponse. */
    @Override
    @EntityGraph(attributePaths = {"movie", "room", "room.cinema"})
    Page<Showtime> findAll(Specification<Showtime> spec, Pageable pageable);

    @EntityGraph(attributePaths = {"movie", "room", "room.cinema"})
    Optional<Showtime> findWithDetailsById(Long id);

    /**
     * Kiem tra trung lich tren cung 1 phong: 2 khoang [start, end) giao nhau khi
     * existing.start < newEnd VA existing.end > newStart. Suat da CANCELLED khong tinh.
     * excludeId: id suat dang sua (truyen -1 khi tao moi).
     */
    @Query("""
            SELECT COUNT(s) > 0 FROM Showtime s
            WHERE s.room.id = :roomId
              AND s.id <> :excludeId
              AND s.status <> com.example.cinemabooking.common.enums.ShowtimeStatus.CANCELLED
              AND s.startTime < :endTime
              AND s.endTime > :startTime
            """)
    boolean existsOverlapping(@Param("roomId") Long roomId,
                              @Param("startTime") LocalDateTime startTime,
                              @Param("endTime") LocalDateTime endTime,
                              @Param("excludeId") Long excludeId);

    /**
     * Khoa dong Room (SELECT ... FOR UPDATE) trong transaction tao/sua suat chieu.
     * 2 admin tao suat trung gio cung phong cung luc se phai xep hang, nen
     * kiem tra trung lich luon thay du lieu moi nhat (tranh race condition check-then-insert).
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM Room r JOIN FETCH r.cinema WHERE r.id = :roomId")
    Optional<Room> lockRoomById(@Param("roomId") Long roomId);

    /** Suat chieu da co ghe duoc dat (co BookingSeat tham chieu) thi khong duoc xoa cung. */
    @Query("SELECT COUNT(bs) > 0 FROM BookingSeat bs WHERE bs.showtimeSeat.showtime.id = :showtimeId")
    boolean hasBookings(@Param("showtimeId") Long showtimeId);
}
