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
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Optional;

@Repository
public interface IShowtimeRepository extends JpaRepository<Showtime, Long>, JpaSpecificationExecutor<Showtime> {

    @Override
    @EntityGraph(attributePaths = {"movie", "room", "room.cinema"})
    Page<Showtime> findAll(Specification<Showtime> spec, Pageable pageable);

    @Override
    @EntityGraph(attributePaths = {"movie", "room", "room.cinema"})
    java.util.List<Showtime> findAll(Specification<Showtime> spec, org.springframework.data.domain.Sort sort);

    @EntityGraph(attributePaths = {"movie", "room", "room.cinema"})
    Optional<Showtime> findWithDetailsById(Long id);

    // Hai suất trùng nhau khi existing.start < newEnd và existing.end > newStart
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

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM Room r JOIN FETCH r.cinema WHERE r.id = :roomId")
    Optional<Room> lockRoomById(@Param("roomId") Long roomId);

    @Query("SELECT COUNT(bs) > 0 FROM BookingSeat bs WHERE bs.showtimeSeat.showtime.id = :showtimeId")
    boolean hasBookings(@Param("showtimeId") Long showtimeId);

    @Modifying(flushAutomatically = true)
    @Query("""
            UPDATE Showtime s
            SET s.status = com.example.cinemabooking.common.enums.ShowtimeStatus.FINISHED
            WHERE s.status = com.example.cinemabooking.common.enums.ShowtimeStatus.SCHEDULED
              AND s.endTime <= :now
            """)
    int updateFinishedShowtimes(@Param("now") LocalDateTime now);

    @Query("""
            SELECT s FROM Showtime s
            WHERE s.movie.id = :movieId
              AND s.status = com.example.cinemabooking.common.enums.ShowtimeStatus.SCHEDULED
              AND s.endTime >= :now
            ORDER BY s.startTime ASC
            """)
    java.util.List<Showtime> findUpcomingByMovieId(@Param("movieId") Long movieId, @Param("now") LocalDateTime now);

    @EntityGraph(attributePaths = {"movie", "room", "room.cinema"})
    @Query("""
            SELECT s FROM Showtime s
            WHERE s.movie.id = :movieId
              AND (:cinemaId IS NULL OR s.room.cinema.id = :cinemaId)
              AND (:startDate IS NULL OR s.startTime >= :startDate)
              AND (:endDate IS NULL OR s.startTime < :endDate)
              AND s.status <> com.example.cinemabooking.common.enums.ShowtimeStatus.CANCELLED
            ORDER BY s.startTime ASC
            """)
    java.util.List<Showtime> findByMovieAndFilters(@Param("movieId") Long movieId,
                                                  @Param("cinemaId") Long cinemaId,
                                                  @Param("startDate") LocalDateTime startDate,
                                                  @Param("endDate") LocalDateTime endDate);

    @EntityGraph(attributePaths = {"movie", "room", "room.cinema"})
    @Query("""
            SELECT s FROM Showtime s
            WHERE (:cinemaId IS NULL OR s.room.cinema.id = :cinemaId)
              AND s.startTime >= :startDate
              AND s.startTime < :endDate
              AND s.status <> com.example.cinemabooking.common.enums.ShowtimeStatus.CANCELLED
            ORDER BY s.startTime ASC
            """)
    java.util.List<Showtime> findDailyShowtimes(@Param("startDate") LocalDateTime startDate,
                                                @Param("endDate") LocalDateTime endDate,
                                                @Param("cinemaId") Long cinemaId);
}
