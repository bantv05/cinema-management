package com.example.cinemabooking.modules.cinema.service.impl;

import com.example.cinemabooking.common.enums.ActiveStatus;
import com.example.cinemabooking.common.exception.BadRequestException;
import com.example.cinemabooking.common.exception.ResourceNotFoundException;
import com.example.cinemabooking.modules.cinema.dto.SeatBatchRequest;
import com.example.cinemabooking.modules.cinema.dto.SeatMapResponse;
import com.example.cinemabooking.modules.cinema.dto.SeatRequest;
import com.example.cinemabooking.modules.cinema.entity.Room;
import com.example.cinemabooking.modules.cinema.entity.Seat;
import com.example.cinemabooking.modules.cinema.entity.SeatType;
import com.example.cinemabooking.modules.cinema.mapper.SeatMapper;
import com.example.cinemabooking.modules.cinema.repository.IRoomRepository;
import com.example.cinemabooking.modules.cinema.repository.ISeatRepository;
import com.example.cinemabooking.modules.cinema.repository.ISeatTypeRepository;
import com.example.cinemabooking.modules.cinema.service.ISeatService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SeatService implements ISeatService {

    private final ISeatRepository seatRepository;
    private final IRoomRepository roomRepository;
    private final ISeatTypeRepository seatTypeRepository;
    private final SeatMapper seatMapper;

    @Override
    public SeatMapResponse getSeatMapByRoomId(Long roomId) {
        Room room = findRoom(roomId);
        List<Seat> seats = seatRepository.findByRoomIdOrderBySeatRowAscSeatColumnAsc(roomId);
        return seatMapper.toMapResponse(room, seats);
    }

    @Override
    @Transactional
    public SeatMapResponse updateSeatMap(Long roomId, SeatBatchRequest request) {
        Room room = findRoom(roomId);

        if (roomRepository.hasShowtimes(roomId)) {
            throw new BadRequestException("Phòng đã có suất chiếu, không thể thay đổi sơ đồ ghế");
        }

        if (request.getTotalRows() == null || request.getTotalColumns() == null) {
            throw new BadRequestException("Số hàng và số cột không được để trống");
        }

        int totalRows = request.getTotalRows();
        int totalColumns = request.getTotalColumns();
        validateDimensions(totalRows, totalColumns);

        List<SeatRequest> seatRequests = request.getSeats();
        if (seatRequests == null || seatRequests.isEmpty()) {
            throw new BadRequestException("Danh sách vị trí ghế không được để trống");
        }

        Set<Long> seatTypeIds = seatRequests.stream()
                .filter(sr -> !Boolean.TRUE.equals(sr.getIsAisle()))
                .map(SeatRequest::getSeatTypeId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        Map<Long, SeatType> seatTypeMap = seatTypeRepository.findAllById(seatTypeIds).stream()
                .collect(Collectors.toMap(SeatType::getId, Function.identity()));

        for (Long seatTypeId : seatTypeIds) {
            if (!seatTypeMap.containsKey(seatTypeId)) {
                throw new ResourceNotFoundException("Loại ghế", seatTypeId);
            }
        }

        Set<String> seenPositions = new HashSet<>();
        List<Seat> newSeats = new ArrayList<>();
        int totalBookableSeats = 0;

        for (SeatRequest seatRequest : seatRequests) {
            String row = validateRow(seatRequest.getSeatRow(), totalRows);

            Integer column = seatRequest.getSeatColumn();
            if (column == null || column < 1 || column > totalColumns) {
                throw new BadRequestException("Cột ghế không hợp lệ tại hàng " + row);
            }

            boolean isAisle = Boolean.TRUE.equals(seatRequest.getIsAisle());
            SeatType seatType = null;

            if (isAisle) {
                if (seatRequest.getSeatTypeId() != null) {
                    throw new BadRequestException("Lối đi tại vị trí (" + row + ", " + column + ") không được có loại ghế");
                }
            } else {
                if (seatRequest.getSeatTypeId() == null) {
                    throw new BadRequestException("Ghế tại vị trí (" + row + ", " + column + ") thiếu loại ghế");
                }
                seatType = seatTypeMap.get(seatRequest.getSeatTypeId());
            }

            int span = 1;
            if (isAisle) {
                if (seatRequest.getSeatSpan() != null && seatRequest.getSeatSpan() != 1) {
                    throw new BadRequestException("Lối đi tại vị trí (" + row + ", " + column + ") không thể có seatSpan lớn hơn 1");
                }
            } else {
                if (seatRequest.getSeatSpan() != null) {
                    span = seatRequest.getSeatSpan();
                } else if (isCoupleType(seatType)) {
                    span = 2;
                }
                if (span != 1 && span != 2) {
                    throw new BadRequestException("Độ rộng ghế (seatSpan) chỉ có thể là 1 hoặc 2");
                }
            }

            if (column + span - 1 > totalColumns) {
                throw new BadRequestException("Ghế tại hàng " + row + ", cột " + column + " (chiếm " + span
                        + " ô) vượt quá số cột tối đa của phòng (" + totalColumns + ")");
            }

            for (int c = column; c < column + span; c++) {
                String posKey = row + "_" + c;
                if (!seenPositions.add(posKey)) {
                    throw new BadRequestException("Vị trí (" + row + ", " + c + ") bị trùng lặp hoặc bị chiếm dụng bởi ghế khác/lối đi");
                }
            }

            ActiveStatus status = seatRequest.getStatus() != null
                    ? seatRequest.getStatus()
                    : ActiveStatus.ACTIVE;

            Seat seat = new Seat();
            seat.setRoom(room);
            seat.setSeatRow(row);
            seat.setSeatColumn(column);
            seat.setSeatSpan(span);
            seat.setIsAisle(isAisle);
            seat.setSeatType(seatType);
            seat.setStatus(status);

            if (!isAisle && status == ActiveStatus.ACTIVE) {
                totalBookableSeats++;
            }

            newSeats.add(seat);
        }

        seatRepository.deleteByRoomId(roomId);
        seatRepository.flush();

        List<Seat> savedSeats = seatRepository.saveAll(newSeats);

        room.setTotalRows(totalRows);
        room.setTotalColumns(totalColumns);
        room.setTotalSeats(totalBookableSeats);

        return seatMapper.toMapResponse(room, savedSeats);
    }

    private boolean isCoupleType(SeatType seatType) {
        if (seatType == null || seatType.getName() == null) return false;
        String name = seatType.getName().toLowerCase();
        return name.contains("đôi") || name.contains("doi")
                || name.contains("couple") || name.contains("sweetbox");
    }

    private void validateDimensions(int totalRows, int totalColumns) {
        if (totalRows < 1 || totalRows > 26) {
            throw new BadRequestException("Số hàng phải từ 1 đến 26");
        }
        if (totalColumns < 1 || totalColumns > 30) {
            throw new BadRequestException("Số cột phải từ 1 đến 30");
        }
    }

    private String validateRow(String seatRow, int totalRows) {
        if (seatRow == null || seatRow.trim().isEmpty()) {
            throw new BadRequestException("Hàng ghế không được để trống");
        }

        String row = seatRow.trim().toUpperCase();
        if (row.length() != 1 || row.charAt(0) < 'A' || row.charAt(0) > 'Z') {
            throw new BadRequestException("Hàng ghế phải từ A đến Z");
        }

        int rowIndex = row.charAt(0) - 'A' + 1;
        if (rowIndex > totalRows) {
            throw new BadRequestException("Hàng ghế " + row + " vượt quá số hàng của phòng");
        }
        return row;
    }

    private Room findRoom(Long roomId) {
        return roomRepository.findById(roomId)
                .orElseThrow(() -> new ResourceNotFoundException("Phòng chiếu", roomId));
    }
}
