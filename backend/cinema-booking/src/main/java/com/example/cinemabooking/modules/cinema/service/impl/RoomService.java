package com.example.cinemabooking.modules.cinema.service.impl;

import com.example.cinemabooking.common.enums.RoomStatus;
import com.example.cinemabooking.common.exception.BadRequestException;
import com.example.cinemabooking.common.exception.DuplicateResourceException;
import com.example.cinemabooking.common.exception.ResourceNotFoundException;
import com.example.cinemabooking.modules.cinema.dto.RoomRequest;
import com.example.cinemabooking.modules.cinema.dto.RoomResponse;
import com.example.cinemabooking.modules.cinema.entity.Cinema;
import com.example.cinemabooking.modules.cinema.entity.Room;
import com.example.cinemabooking.modules.cinema.mapper.RoomMapper;
import com.example.cinemabooking.modules.cinema.repository.ICinemaRepository;
import com.example.cinemabooking.modules.cinema.repository.IRoomRepository;
import com.example.cinemabooking.modules.cinema.repository.ISeatRepository;
import com.example.cinemabooking.modules.cinema.service.IRoomService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class RoomService implements IRoomService {

    private static final Sort SORT_BY_NAME = Sort.by("name");

    private final IRoomRepository roomRepository;
    private final ICinemaRepository cinemaRepository;
    private final ISeatRepository seatRepository;
    private final RoomMapper roomMapper;

    @Override
    public List<RoomResponse> getAllRooms(Long cinemaId) {
        List<Room> rooms;
        if (cinemaId == null) {
            rooms = roomRepository.findAll(Sort.by("cinema.name", "name"));
        } else {
            findCinema(cinemaId);
            rooms = roomRepository.findByCinemaId(cinemaId, SORT_BY_NAME);
        }
        return rooms.stream().map(roomMapper::toResponse).toList();
    }

    @Override
    public RoomResponse getRoomById(Long id) {
        return roomMapper.toResponse(findRoom(id));
    }

    @Override
    @Transactional
    public RoomResponse createRoom(RoomRequest request) {
        Cinema cinema = findCinema(request.getCinemaId());
        String name = request.getName().trim();
        if (roomRepository.existsByCinemaIdAndNameIgnoreCase(cinema.getId(), name)) {
            throw new DuplicateResourceException("Phòng '" + name + "' đã tồn tại trong rạp " + cinema.getName());
        }
        Room room = new Room();
        room.setCinema(cinema);
        room.setName(name);
        room.setTotalRows(request.getTotalRows());
        room.setTotalColumns(request.getTotalColumns());
        // Phong moi chua co ghe; totalSeats duoc cap nhat khi thiet ke so do ghe
        room.setTotalSeats(0);
        room.setStatus(request.getStatus() != null ? request.getStatus() : RoomStatus.ACTIVE);
        return roomMapper.toResponse(roomRepository.save(room));
    }

    @Override
    @Transactional
    public RoomResponse updateRoom(Long id, RoomRequest request) {
        Room room = findRoom(id);
        Cinema cinema = room.getCinema();
        boolean hasSeats = seatRepository.existsByRoomId(id);

        if (!Objects.equals(cinema.getId(), request.getCinemaId())) {
            if (hasSeats || roomRepository.hasShowtimes(id)) {
                throw new BadRequestException("Không thể chuyển phòng đã có ghế hoặc suất chiếu sang rạp khác");
            }
            cinema = findCinema(request.getCinemaId());
        }

        String name = request.getName().trim();
        if (roomRepository.existsByCinemaIdAndNameIgnoreCaseAndIdNot(cinema.getId(), name, id)) {
            throw new DuplicateResourceException("Phòng '" + name + "' đã tồn tại trong rạp " + cinema.getName());
        }

        boolean sizeChanged = !Objects.equals(room.getTotalRows(), request.getTotalRows())
                || !Objects.equals(room.getTotalColumns(), request.getTotalColumns());
        if (sizeChanged && hasSeats) {
            throw new BadRequestException("Phòng đã có sơ đồ ghế, hãy chỉnh số hàng/cột qua chức năng sơ đồ ghế");
        }

        room.setCinema(cinema);
        room.setName(name);
        room.setTotalRows(request.getTotalRows());
        room.setTotalColumns(request.getTotalColumns());
        if (request.getStatus() != null) {
            room.setStatus(request.getStatus());
        }
        return roomMapper.toResponse(room);
    }

    /** Phong da co ghe hoac suat chieu thi khong cho xoa; chuyen sang MAINTENANCE neu muon tam dung. */
    @Override
    @Transactional
    public void deleteRoom(Long id) {
        Room room = findRoom(id);
        if (roomRepository.hasShowtimes(id)) {
            throw new BadRequestException("Không thể xóa phòng đã có suất chiếu");
        }
        if (seatRepository.existsByRoomId(id)) {
            throw new BadRequestException("Không thể xóa phòng đã có sơ đồ ghế");
        }
        roomRepository.delete(room);
    }

    private Room findRoom(Long id) {
        return roomRepository.findWithCinemaById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Phòng chiếu", id));
    }

    private Cinema findCinema(Long id) {
        return cinemaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Rạp", id));
    }
}
