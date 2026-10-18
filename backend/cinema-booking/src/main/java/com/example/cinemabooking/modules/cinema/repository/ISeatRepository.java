package com.example.cinemabooking.modules.cinema.repository;

import com.example.cinemabooking.modules.cinema.entity.Seat;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

/** Hien chi dung de kiem tra rang buoc truoc khi sua/xoa Room va SeatType. CRUD ghe lam o chuc nang so do ghe. */
@Repository
public interface ISeatRepository extends JpaRepository<Seat, Long> {

    boolean existsByRoomId(Long roomId);

    boolean existsBySeatTypeId(Long seatTypeId);
}
