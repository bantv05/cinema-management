package com.example.cinemabooking.modules.cinema.service.impl;

import com.example.cinemabooking.common.exception.BadRequestException;
import com.example.cinemabooking.common.exception.DuplicateResourceException;
import com.example.cinemabooking.common.exception.ResourceNotFoundException;
import com.example.cinemabooking.modules.cinema.dto.SeatTypeRequest;
import com.example.cinemabooking.modules.cinema.dto.SeatTypeResponse;
import com.example.cinemabooking.modules.cinema.entity.SeatType;
import com.example.cinemabooking.modules.cinema.mapper.SeatTypeMapper;
import com.example.cinemabooking.modules.cinema.repository.ISeatRepository;
import com.example.cinemabooking.modules.cinema.repository.ISeatTypeRepository;
import com.example.cinemabooking.modules.cinema.service.ISeatTypeService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SeatTypeService implements ISeatTypeService {

    private final ISeatTypeRepository seatTypeRepository;
    private final ISeatRepository seatRepository;
    private final SeatTypeMapper seatTypeMapper;

    @Override
    public List<SeatTypeResponse> getAllSeatTypes() {
        return seatTypeRepository.findAll(Sort.by("priceMultiplier", "name")).stream()
                .map(seatTypeMapper::toResponse)
                .toList();
    }

    @Override
    public SeatTypeResponse getSeatTypeById(Long id) {
        return seatTypeMapper.toResponse(findSeatType(id));
    }

    @Override
    @Transactional
    public SeatTypeResponse createSeatType(SeatTypeRequest request) {
        String name = request.getName().trim();
        if (seatTypeRepository.existsByNameIgnoreCase(name)) {
            throw new DuplicateResourceException("Loại ghế '" + name + "' đã tồn tại");
        }
        return seatTypeMapper.toResponse(seatTypeRepository.save(seatTypeMapper.toEntity(request)));
    }

    @Override
    @Transactional
    public SeatTypeResponse updateSeatType(Long id, SeatTypeRequest request) {
        SeatType seatType = findSeatType(id);
        String name = request.getName().trim();
        if (seatTypeRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new DuplicateResourceException("Loại ghế '" + name + "' đã tồn tại");
        }
        seatTypeMapper.updateEntity(seatType, request);
        return seatTypeMapper.toResponse(seatType);
    }

    @Override
    @Transactional
    public void deleteSeatType(Long id) {
        SeatType seatType = findSeatType(id);
        if (seatRepository.existsBySeatTypeId(id)) {
            throw new BadRequestException("Không thể xóa loại ghế đang được sử dụng trong sơ đồ ghế");
        }
        seatTypeRepository.delete(seatType);
    }

    private SeatType findSeatType(Long id) {
        return seatTypeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Loại ghế", id));
    }
}
