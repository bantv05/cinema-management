package com.example.cinemabooking.modules.cinema.repository;

import com.example.cinemabooking.modules.cinema.entity.Room;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface IRoomRepository extends JpaRepository<Room, Long> {

    @EntityGraph(attributePaths = "cinema")
    List<Room> findAll(Sort sort);

    @EntityGraph(attributePaths = "cinema")
    List<Room> findByCinemaId(Long cinemaId, Sort sort);

    @EntityGraph(attributePaths = "cinema")
    Optional<Room> findWithCinemaById(Long id);

    boolean existsByCinemaId(Long cinemaId);

    boolean existsByCinemaIdAndNameIgnoreCase(Long cinemaId, String name);

    boolean existsByCinemaIdAndNameIgnoreCaseAndIdNot(Long cinemaId, String name, Long id);

    @Query("select count(s) > 0 from Showtime s where s.room.id = :roomId")
    boolean hasShowtimes(@Param("roomId") Long roomId);
}
