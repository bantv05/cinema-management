package com.example.cinemabooking.modules.booking.repository;

import com.example.cinemabooking.modules.booking.entity.Ticket;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;

@Repository
public interface ITicketRepository extends JpaRepository<Ticket, Long> {

    @Query("SELECT t FROM Ticket t WHERE t.bookingSeat.id IN :bookingSeatIds")
    List<Ticket> findByBookingSeatIds(@Param("bookingSeatIds") Collection<Long> bookingSeatIds);
}
