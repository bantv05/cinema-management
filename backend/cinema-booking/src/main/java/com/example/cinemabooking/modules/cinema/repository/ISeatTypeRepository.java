package com.example.cinemabooking.modules.cinema.repository;

import com.example.cinemabooking.modules.cinema.entity.SeatType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ISeatTypeRepository extends JpaRepository<SeatType, Long> {

    boolean existsByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);
}
