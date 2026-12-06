package com.example.cinemabooking.modules.cinema.repository;

import com.example.cinemabooking.modules.cinema.entity.Seat;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ISeatRepository extends JpaRepository<Seat, Long> {

    boolean existsByRoomId(Long roomId);

    boolean existsBySeatTypeId(Long seatTypeId);

    @EntityGraph(attributePaths = {"seatType"})
    List<Seat> findByRoomIdOrderBySeatRowAscSeatColumnAsc(Long roomId);

    @Modifying(flushAutomatically = true)
    @Query("DELETE FROM Seat s WHERE s.room.id = :roomId")
    void deleteByRoomId(@Param("roomId") Long roomId);
}
