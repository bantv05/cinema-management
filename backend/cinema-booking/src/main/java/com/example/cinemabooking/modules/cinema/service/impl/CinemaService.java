package com.example.cinemabooking.modules.cinema.service.impl;

import com.example.cinemabooking.common.enums.ActiveStatus;
import com.example.cinemabooking.common.exception.BadRequestException;
import com.example.cinemabooking.common.exception.DuplicateResourceException;
import com.example.cinemabooking.common.exception.ResourceNotFoundException;
import com.example.cinemabooking.modules.cinema.dto.CinemaRequest;
import com.example.cinemabooking.modules.cinema.dto.CinemaResponse;
import com.example.cinemabooking.modules.cinema.entity.Cinema;
import com.example.cinemabooking.modules.cinema.mapper.CinemaMapper;
import com.example.cinemabooking.modules.cinema.repository.ICinemaRepository;
import com.example.cinemabooking.modules.cinema.repository.IRoomRepository;
import com.example.cinemabooking.modules.cinema.service.ICinemaService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CinemaService implements ICinemaService {

    private static final Sort SORT_BY_NAME = Sort.by("name");

    private final ICinemaRepository cinemaRepository;
    private final IRoomRepository roomRepository;
    private final CinemaMapper cinemaMapper;

    @Override
    public List<CinemaResponse> getAllCinemas(ActiveStatus status) {
        List<Cinema> cinemas = status == null
                ? cinemaRepository.findAll(SORT_BY_NAME)
                : cinemaRepository.findByStatus(status, SORT_BY_NAME);
        return cinemas.stream().map(cinemaMapper::toResponse).toList();
    }

    @Override
    public CinemaResponse getCinemaById(Long id) {
        return cinemaMapper.toResponse(findCinema(id));
    }

    @Override
    @Transactional
    public CinemaResponse createCinema(CinemaRequest request) {
        String name = request.getName().trim();
        if (cinemaRepository.existsByNameIgnoreCase(name)) {
            throw new DuplicateResourceException("Rạp '" + name + "' đã tồn tại");
        }
        return cinemaMapper.toResponse(cinemaRepository.save(cinemaMapper.toEntity(request)));
    }

    @Override
    @Transactional
    public CinemaResponse updateCinema(Long id, CinemaRequest request) {
        Cinema cinema = findCinema(id);
        String name = request.getName().trim();
        if (cinemaRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new DuplicateResourceException("Rạp '" + name + "' đã tồn tại");
        }
        cinemaMapper.updateEntity(cinema, request);
        return cinemaMapper.toResponse(cinema);
    }

    /** Rap con phong thi khong cho xoa; muon ngung hoat dong thi cap nhat status = INACTIVE. */
    @Override
    @Transactional
    public void deleteCinema(Long id) {
        Cinema cinema = findCinema(id);
        if (roomRepository.existsByCinemaId(id)) {
            throw new BadRequestException("Không thể xóa rạp đang có phòng chiếu. Hãy chuyển trạng thái sang INACTIVE");
        }
        cinemaRepository.delete(cinema);
    }

    private Cinema findCinema(Long id) {
        return cinemaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Rạp", id));
    }
}
