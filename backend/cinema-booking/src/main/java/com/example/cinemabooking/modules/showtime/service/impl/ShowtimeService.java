package com.example.cinemabooking.modules.showtime.service.impl;

import com.example.cinemabooking.common.dto.PageResponse;
import com.example.cinemabooking.common.enums.ActiveStatus;
import com.example.cinemabooking.common.enums.MovieStatus;
import com.example.cinemabooking.common.enums.RoomStatus;
import com.example.cinemabooking.common.enums.ShowtimeSeatStatus;
import com.example.cinemabooking.common.enums.ShowtimeStatus;
import com.example.cinemabooking.common.exception.BadRequestException;
import com.example.cinemabooking.common.exception.ResourceNotFoundException;
import com.example.cinemabooking.modules.cinema.entity.Room;
import com.example.cinemabooking.modules.cinema.entity.Seat;
import com.example.cinemabooking.modules.movie.entity.Movie;
import com.example.cinemabooking.modules.movie.repository.IMovieRepository;
import com.example.cinemabooking.modules.showtime.dto.ShowtimeRequest;
import com.example.cinemabooking.modules.showtime.dto.ShowtimeResponse;
import com.example.cinemabooking.modules.showtime.dto.ShowtimeSeatMapResponse;
import com.example.cinemabooking.modules.showtime.entity.Showtime;
import com.example.cinemabooking.modules.showtime.entity.ShowtimeSeat;
import com.example.cinemabooking.modules.showtime.mapper.ShowtimeMapper;
import com.example.cinemabooking.modules.showtime.repository.IShowtimeRepository;
import com.example.cinemabooking.modules.showtime.repository.IShowtimeSeatRepository;
import com.example.cinemabooking.modules.showtime.service.IShowtimeService;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ShowtimeService implements IShowtimeService {

    /** Truyen vao existsOverlapping khi tao moi (khong co suat nao can bo qua). */
    private static final long NO_EXCLUDE_ID = -1L;

    private final IShowtimeRepository showtimeRepository;
    private final IShowtimeSeatRepository showtimeSeatRepository;
    private final IMovieRepository movieRepository;
    private final ShowtimeMapper showtimeMapper;

    @Override
    public PageResponse<ShowtimeResponse> getShowtimes(Long movieId, Long cinemaId, Long roomId, LocalDate date,
                                                       ShowtimeStatus status, Pageable pageable) {
        Page<Showtime> showtimes = showtimeRepository.findAll(
                buildFilter(movieId, cinemaId, roomId, date, status), pageable);

        // Dem ghe cho ca trang trong 1 query thay vi 1 query / suat
        Map<Long, long[]> seatCounts = countSeats(showtimes.getContent().stream().map(Showtime::getId).toList());
        return PageResponse.of(showtimes.map(showtime -> {
            long[] counts = seatCounts.getOrDefault(showtime.getId(), new long[]{0, 0});
            return showtimeMapper.toResponse(showtime, counts[0], counts[1]);
        }));
    }

    @Override
    public ShowtimeResponse getShowtimeById(Long id) {
        return toResponse(findShowtime(id));
    }

    @Override
    public ShowtimeSeatMapResponse getSeatMap(Long showtimeId) {
        Showtime showtime = findShowtime(showtimeId);
        Room room = showtime.getRoom();
        return new ShowtimeSeatMapResponse(
                showtime.getId(),
                room.getTotalRows(),
                room.getTotalColumns(),
                showtimeSeatRepository.findSeatMap(showtimeId).stream()
                        .map(showtimeMapper::toSeatResponse)
                        .toList());
    }

    @Override
    @Transactional
    public ShowtimeResponse createShowtime(ShowtimeRequest request) {
        Movie movie = findMovie(request.getMovieId());
        // Khoa phong truoc khi kiem tra trung lich de 2 request dong thoi khong cung lot qua
        Room room = lockRoom(request.getRoomId());
        ShowtimeStatus status = request.getStatus() != null ? request.getStatus() : ShowtimeStatus.SCHEDULED;

        validateMovie(movie);
        validateRoom(room);
        validateStartTimeInFuture(request.getStartTime());
        LocalDateTime endTime = calculateEndTime(request.getStartTime(), movie);
        validateWithinMovieRun(movie, request.getStartTime());
        if (status != ShowtimeStatus.CANCELLED) {
            validateNoOverlap(room.getId(), request.getStartTime(), endTime, NO_EXCLUDE_ID);
        }

        List<Seat> seats = showtimeSeatRepository.findBookableSeatsByRoomId(room.getId());
        if (seats.isEmpty()) {
            throw new BadRequestException("Phòng '" + room.getName() + "' chưa có sơ đồ ghế, không thể tạo suất chiếu");
        }

        Showtime showtime = new Showtime();
        showtime.setMovie(movie);
        showtime.setRoom(room);
        showtime.setStartTime(request.getStartTime());
        showtime.setEndTime(endTime);
        showtime.setBasePrice(request.getBasePrice());
        showtime.setIsAutoGenerated(false);
        showtime.setStatus(status);
        showtimeRepository.save(showtime);

        generateShowtimeSeats(showtime, seats);
        return showtimeMapper.toResponse(showtime, seats.size(), seats.size());
    }

    /**
     * Suat da co ghe bi giu/da ban: chi cho doi trang thai (vd: huy suat), khong doi phim/phong/gio/gia
     * vi se lam sai ve cua khach. Chua ban ghe nao: doi phong thi sinh lai ghe, doi gia thi tinh lai gia.
     */
    @Override
    @Transactional
    public ShowtimeResponse updateShowtime(Long id, ShowtimeRequest request) {
        Showtime showtime = findShowtime(id);
        boolean movieChanged = !Objects.equals(showtime.getMovie().getId(), request.getMovieId());
        boolean roomChanged = !Objects.equals(showtime.getRoom().getId(), request.getRoomId());
        boolean timeChanged = !showtime.getStartTime().isEqual(request.getStartTime());
        boolean priceChanged = showtime.getBasePrice().compareTo(request.getBasePrice()) != 0;
        ShowtimeStatus newStatus = request.getStatus() != null ? request.getStatus() : showtime.getStatus();

        if (showtime.getStatus() == ShowtimeStatus.FINISHED) {
            throw new BadRequestException("Không thể sửa suất chiếu đã kết thúc");
        }
        boolean hasSoldSeats = showtimeSeatRepository
                .existsByShowtimeIdAndStatusNot(id, ShowtimeSeatStatus.AVAILABLE);
        if (hasSoldSeats && (movieChanged || roomChanged || timeChanged || priceChanged)) {
            throw new BadRequestException(
                    "Suất chiếu đã có ghế được giữ/đặt, chỉ được đổi trạng thái (ví dụ hủy suất)");
        }

        Movie movie = movieChanged ? findMovie(request.getMovieId()) : showtime.getMovie();
        // Luon khoa phong dich (ke ca khi khong doi phong) de kiem tra trung lich an toan
        Room room = lockRoom(request.getRoomId());

        if (movieChanged) {
            validateMovie(movie);
        }
        if (roomChanged) {
            validateRoom(room);
        }
        if (timeChanged) {
            validateStartTimeInFuture(request.getStartTime());
        }
        LocalDateTime endTime = calculateEndTime(request.getStartTime(), movie);
        if (movieChanged || timeChanged) {
            validateWithinMovieRun(movie, request.getStartTime());
        }
        if (newStatus != ShowtimeStatus.CANCELLED) {
            validateNoOverlap(room.getId(), request.getStartTime(), endTime, id);
        }

        List<Seat> newSeats = null;
        if (roomChanged) {
            newSeats = showtimeSeatRepository.findBookableSeatsByRoomId(room.getId());
            if (newSeats.isEmpty()) {
                throw new BadRequestException("Phòng '" + room.getName() + "' chưa có sơ đồ ghế");
            }
        }

        showtime.setMovie(movie);
        showtime.setRoom(room);
        showtime.setStartTime(request.getStartTime());
        showtime.setEndTime(endTime);
        showtime.setBasePrice(request.getBasePrice());
        showtime.setStatus(newStatus);

        if (roomChanged) {
            // deleteByShowtimeId clear persistence context -> flush thay doi cua showtime truoc
            showtimeRepository.flush();
            showtimeSeatRepository.deleteByShowtimeId(id);
            Showtime reloaded = findShowtime(id);
            generateShowtimeSeats(reloaded, newSeats);
            return toResponse(reloaded);
        }
        if (priceChanged) {
            // Dirty checking: chi doi gia tren cac ShowtimeSeat dang duoc quan ly, khong goi save()
            showtimeSeatRepository.findSeatMap(id)
                    .forEach(ss -> ss.setPrice(calculateSeatPrice(request.getBasePrice(), ss.getSeat())));
        }
        return toResponse(showtime);
    }

    /** Suat da co ve (BookingSeat) thi khong xoa cung; chuyen status = CANCELLED thay vi xoa. */
    @Override
    @Transactional
    public void deleteShowtime(Long id) {
        Showtime showtime = findShowtime(id);
        if (showtimeRepository.hasBookings(id)) {
            throw new BadRequestException("Suất chiếu đã có vé được đặt, không thể xóa. Hãy chuyển trạng thái sang CANCELLED");
        }
        if (showtimeSeatRepository.existsByShowtimeIdAndStatusNot(id, ShowtimeSeatStatus.AVAILABLE)) {
            throw new BadRequestException("Suất chiếu đang có ghế được giữ, không thể xóa");
        }
        showtimeSeatRepository.deleteByShowtimeId(id);
        // deleteByShowtimeId da clear context -> xoa theo id thay vi entity cu
        showtimeRepository.deleteById(showtime.getId());
    }

    // ===================== Sinh ghe =====================

    /**
     * Sinh 1 ShowtimeSeat cho moi ghe vat ly ngoi duoc cua phong (da bo loi di va ghe INACTIVE).
     * Gia ghe = basePrice x he so loai ghe, tinh san luc sinh de luc dat ve khong phai tinh lai.
     */
    private void generateShowtimeSeats(Showtime showtime, List<Seat> seats) {
        List<ShowtimeSeat> showtimeSeats = new ArrayList<>(seats.size());
        for (Seat seat : seats) {
            ShowtimeSeat showtimeSeat = new ShowtimeSeat();
            showtimeSeat.setShowtime(showtime);
            showtimeSeat.setSeat(seat);
            showtimeSeat.setPrice(calculateSeatPrice(showtime.getBasePrice(), seat));
            showtimeSeat.setStatus(ShowtimeSeatStatus.AVAILABLE);
            showtimeSeats.add(showtimeSeat);
        }
        showtimeSeatRepository.saveAll(showtimeSeats);
    }

    private BigDecimal calculateSeatPrice(BigDecimal basePrice, Seat seat) {
        return basePrice.multiply(seat.getSeatType().getPriceMultiplier()).setScale(2, RoundingMode.HALF_UP);
    }

    // ===================== Validation =====================

    private void validateMovie(Movie movie) {
        if (movie.getStatus() == MovieStatus.ENDED) {
            throw new BadRequestException("Phim '" + movie.getTitle() + "' đã ngừng chiếu");
        }
    }

    private void validateRoom(Room room) {
        if (room.getStatus() != RoomStatus.ACTIVE) {
            throw new BadRequestException("Phòng '" + room.getName() + "' đang bảo trì");
        }
        if (room.getCinema().getStatus() != ActiveStatus.ACTIVE) {
            throw new BadRequestException("Rạp '" + room.getCinema().getName() + "' đang ngừng hoạt động");
        }
    }

    private void validateStartTimeInFuture(LocalDateTime startTime) {
        if (!startTime.isAfter(LocalDateTime.now())) {
            throw new BadRequestException("Giờ bắt đầu phải ở tương lai");
        }
    }

    /** Ngay chieu phai nam trong khoang [releaseDate, endDate] cua phim (endDate null = chua dinh ngay ngung). */
    private void validateWithinMovieRun(Movie movie, LocalDateTime startTime) {
        LocalDate showDate = startTime.toLocalDate();
        if (showDate.isBefore(movie.getReleaseDate())) {
            throw new BadRequestException("Phim chưa khởi chiếu, ngày khởi chiếu là " + movie.getReleaseDate());
        }
        if (movie.getEndDate() != null && showDate.isAfter(movie.getEndDate())) {
            throw new BadRequestException("Phim đã hết thời gian chiếu (ngày ngừng chiếu " + movie.getEndDate() + ")");
        }
    }

    private void validateNoOverlap(Long roomId, LocalDateTime startTime, LocalDateTime endTime, Long excludeId) {
        if (showtimeRepository.existsOverlapping(roomId, startTime, endTime, excludeId)) {
            throw new BadRequestException("Phòng đã có suất chiếu khác trong khoảng "
                    + startTime + " - " + endTime);
        }
    }

    private LocalDateTime calculateEndTime(LocalDateTime startTime, Movie movie) {
        return startTime.plusMinutes(movie.getDurationMinutes());
    }

    // ===================== Truy van ho tro =====================

    private Specification<Showtime> buildFilter(Long movieId, Long cinemaId, Long roomId, LocalDate date,
                                                ShowtimeStatus status) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (movieId != null) {
                predicates.add(cb.equal(root.get("movie").get("id"), movieId));
            }
            if (roomId != null) {
                predicates.add(cb.equal(root.get("room").get("id"), roomId));
            }
            if (cinemaId != null) {
                predicates.add(cb.equal(root.get("room").get("cinema").get("id"), cinemaId));
            }
            if (date != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("startTime"), date.atStartOfDay()));
                predicates.add(cb.lessThan(root.get("startTime"), date.plusDays(1).atStartOfDay()));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }

    /** showtimeId -> [tong ghe, ghe con trong]. */
    private Map<Long, long[]> countSeats(List<Long> showtimeIds) {
        Map<Long, long[]> result = new HashMap<>();
        if (showtimeIds.isEmpty()) {
            return result;
        }
        for (Object[] row : showtimeSeatRepository.countSeatsByShowtimeIds(showtimeIds)) {
            result.put((Long) row[0], new long[]{((Number) row[1]).longValue(), ((Number) row[2]).longValue()});
        }
        return result;
    }

    private ShowtimeResponse toResponse(Showtime showtime) {
        long[] counts = countSeats(List.of(showtime.getId())).getOrDefault(showtime.getId(), new long[]{0, 0});
        return showtimeMapper.toResponse(showtime, counts[0], counts[1]);
    }

    private Showtime findShowtime(Long id) {
        return showtimeRepository.findWithDetailsById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Suất chiếu", id));
    }

    private Movie findMovie(Long id) {
        return movieRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Phim", id));
    }

    private Room lockRoom(Long id) {
        return showtimeRepository.lockRoomById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Phòng chiếu", id));
    }
}
