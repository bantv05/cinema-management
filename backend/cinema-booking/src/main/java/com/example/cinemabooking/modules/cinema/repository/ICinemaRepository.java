package com.example.cinemabooking.modules.cinema.repository;

import com.example.cinemabooking.common.enums.ActiveStatus;
import com.example.cinemabooking.modules.cinema.entity.Cinema;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ICinemaRepository extends JpaRepository<Cinema, Long> {

    List<Cinema> findByStatus(ActiveStatus status, Sort sort);

    boolean existsByNameIgnoreCase(String name);

    /** Dung khi update: kiem tra trung ten voi rap KHAC (bo qua chinh no). */
    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);
}
