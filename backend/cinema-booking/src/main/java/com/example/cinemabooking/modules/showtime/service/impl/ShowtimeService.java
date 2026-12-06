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
import com.example.cinemabooking.modules.showtime.dto.DailyMovieScheduleResponse;
import com.example.cinemabooking.modules.showtime.dto.ShowtimeFilter;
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
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ShowtimeService implements IShowtimeService {

    private static final long NO_EXCLUDE_ID = -1L;

    private final IShowtimeRepository showtimeRepository;
    private final IShowtimeSeatRepository showtimeSeatRepository;
    private final IMovieRepository movieRepository;
    private final ShowtimeMapper showtimeMapper;

    @Override
    @Transactional
    public PageResponse<ShowtimeResponse> getShowtimes(ShowtimeFilter filter, Pageable pageable) {
        showtimeRepository.updateFinishedShowtimes(LocalDateTime.now());

        Page<Showtime> showtimes = showtimeRepository.findAll(buildFilter(filter), pageable);

        Map<Long, long[]> seatCounts = countSeats(showtimes.getContent().stream().map(Showtime::getId).toList());
        return PageResponse.of(showtimes.map(showtime -> {
            long[] counts = seatCounts.getOrDefault(showtime.getId(), new long[]{0, 0});
            return showtimeMapper.toResponse(showtime, counts[0], counts[1]);
        }));
    }

    @Override
    @Transactional
    public List<ShowtimeResponse> getShowtimesByMovieId(Long movieId, LocalDate date, Long cinemaId) {
        findMovie(movieId);

        showtimeRepository.updateFinishedShowtimes(LocalDateTime.now());

        LocalDateTime startDate = date != null ? date.atStartOfDay() : null;
        LocalDateTime endDate = date != null ? date.plusDays(1).atStartOfDay() : null;

        Specification<Showtime> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("movie").get("id"), movieId));
            if (cinemaId != null) {
                predicates.add(cb.equal(root.get("room").get("cinema").get("id"), cinemaId));
            }
            if (startDate != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("startTime"), startDate));
            }
            if (endDate != null) {
                predicates.add(cb.lessThan(root.get("startTime"), endDate));
            }
            predicates.add(cb.notEqual(root.get("status"), ShowtimeStatus.CANCELLED));
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        List<Showtime> showtimes = showtimeRepository.findAll(spec, Sort.by("startTime"));
        if (showtimes.isEmpty()) {
            return List.of();
        }

        Map<Long, long[]> seatCounts = countSeats(showtimes.stream().map(Showtime::getId).toList());

        return showtimes.stream()
                .map(showtime -> {
                    long[] counts = seatCounts.getOrDefault(showtime.getId(), new long[]{0, 0});
                    return showtimeMapper.toResponse(showtime, counts[0], counts[1]);
                })
                .sorted(Comparator.comparing((ShowtimeResponse s) -> s.getStartTime().toLocalDate())
                        .thenComparing(ShowtimeResponse::getCinemaName, String.CASE_INSENSITIVE_ORDER)
                        .thenComparing(ShowtimeResponse::getStartTime))
                .toList();
    }

    private static final ZoneId VIETNAM_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    @Override
    @Transactional
    public List<DailyMovieScheduleResponse> getDailySchedule(LocalDate date, Long cinemaId) {
        LocalDate targetDate = date != null ? date : LocalDate.now(VIETNAM_ZONE);
        LocalDateTime startDate = targetDate.atStartOfDay();
        LocalDateTime endDate = targetDate.plusDays(1).atStartOfDay();

        showtimeRepository.updateFinishedShowtimes(LocalDateTime.now());

        Specification<Showtime> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (cinemaId != null) {
                predicates.add(cb.equal(root.get("room").get("cinema").get("id"), cinemaId));
            }
            predicates.add(cb.greaterThanOrEqualTo(root.get("startTime"), startDate));
            predicates.add(cb.lessThan(root.get("startTime"), endDate));
            predicates.add(cb.notEqual(root.get("status"), ShowtimeStatus.CANCELLED));
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        List<Showtime> showtimes = showtimeRepository.findAll(spec, Sort.by("startTime"));
        if (showtimes.isEmpty()) {
            return List.of();
        }

        Map<Long, long[]> seatCounts = countSeats(showtimes.stream().map(Showtime::getId).toList());

        Map<Long, List<Showtime>> showtimesByMovie = new LinkedHashMap<>();
        for (Showtime st : showtimes) {
            showtimesByMovie.computeIfAbsent(st.getMovie().getId(), k -> new ArrayList<>()).add(st);
        }

        List<DailyMovieScheduleResponse> result = new ArrayList<>();
        for (Map.Entry<Long, List<Showtime>> movieEntry : showtimesByMovie.entrySet()) {
            List<Showtime> movieShowtimes = movieEntry.getValue();
            Movie movie = movieShowtimes.get(0).getMovie();

            Map<Long, List<Showtime>> showtimesByCinema = new LinkedHashMap<>();
            for (Showtime st : movieShowtimes) {
                showtimesByCinema.computeIfAbsent(st.getRoom().getCinema().getId(), k -> new ArrayList<>()).add(st);
            }

            List<DailyMovieScheduleResponse.DailyCinemaScheduleResponse> cinemaResponses = new ArrayList<>();
            for (Map.Entry<Long, List<Showtime>> cinemaEntry : showtimesByCinema.entrySet()) {
                List<Showtime> cinemaShowtimes = cinemaEntry.getValue();
                Room room0 = cinemaShowtimes.get(0).getRoom();

                List<DailyMovieScheduleResponse.ShowtimeSlotResponse> slots = cinemaShowtimes.stream()
                        .map(st -> {
                            long[] counts = seatCounts.getOrDefault(st.getId(), new long[]{0, 0});
                            return DailyMovieScheduleResponse.ShowtimeSlotResponse.builder()
                                    .id(st.getId())
                                    .roomId(st.getRoom().getId())
                                    .roomName(st.getRoom().getName())
                                    .startTime(st.getStartTime())
                                    .endTime(st.getEndTime())
                                    .basePrice(st.getBasePrice())
                                    .status(st.getStatus())
                                    .totalSeats(counts[0])
                                    .availableSeats(counts[1])
                                    .build();
                        })
                        .sorted(Comparator.comparing(DailyMovieScheduleResponse.ShowtimeSlotResponse::getStartTime))
                        .toList();

                cinemaResponses.add(DailyMovieScheduleResponse.DailyCinemaScheduleResponse.builder()
                        .cinemaId(room0.getCinema().getId())
                        .cinemaName(room0.getCinema().getName())
                        .cinemaAddress(room0.getCinema().getAddress())
                        .showtimes(slots)
                        .build());
            }

            cinemaResponses.sort(Comparator.comparing(DailyMovieScheduleResponse.DailyCinemaScheduleResponse::getCinemaName, String.CASE_INSENSITIVE_ORDER));

            result.add(DailyMovieScheduleResponse.builder()
                    .movieId(movie.getId())
                    .movieTitle(movie.getTitle())
                    .posterUrl(movie.getPosterUrl())
                    .durationMinutes(movie.getDurationMinutes())
                    .ageRating(movie.getAgeRating())
                    .language(movie.getLanguage())
                    .subtitle(movie.getSubtitle())
                    .cinemas(cinemaResponses)
                    .build());
        }

        result.sort(Comparator.comparing(DailyMovieScheduleResponse::getMovieTitle, String.CASE_INSENSITIVE_ORDER));
        return result;
    }

    @Override
    @Transactional
    public ShowtimeResponse getShowtimeById(Long id) {
        Showtime showtime = findShowtime(id);
        if (showtime.getStatus() == ShowtimeStatus.SCHEDULED && showtime.getEndTime() != null
                && !showtime.getEndTime().isAfter(LocalDateTime.now())) {
            showtime.setStatus(ShowtimeStatus.FINISHED);
        }
        return toResponse(showtime);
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

    // Khóa dòng phòng trước khi kiểm tra trùng giờ để 2 request đồng thời không tạo đè lịch
    @Override
    @Transactional
    public ShowtimeResponse createShowtime(ShowtimeRequest request) {
        Movie movie = findMovie(request.getMovieId());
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
            showtimeRepository.flush();
            showtimeSeatRepository.deleteByShowtimeId(id);
            Showtime reloaded = findShowtime(id);
            generateShowtimeSeats(reloaded, newSeats);
            return toResponse(reloaded);
        }
        if (priceChanged) {
            showtimeSeatRepository.findSeatMap(id)
                    .forEach(ss -> ss.setPrice(calculateSeatPrice(request.getBasePrice(), ss.getSeat())));
        }
        return toResponse(showtime);
    }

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
        showtimeRepository.deleteById(showtime.getId());
    }

    @Override
    @Transactional
    public int syncFinishedShowtimes() {
        return showtimeRepository.updateFinishedShowtimes(LocalDateTime.now());
    }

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

private Specification<Showtime> buildFilter(ShowtimeFilter f) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (f.getMovieId() != null) {
                predicates.add(cb.equal(root.get("movie").get("id"), f.getMovieId()));
            }
            if (f.getRoomId() != null) {
                predicates.add(cb.equal(root.get("room").get("id"), f.getRoomId()));
            }
            if (f.getCinemaId() != null) {
                predicates.add(cb.equal(root.get("room").get("cinema").get("id"), f.getCinemaId()));
            }
            if (f.getDate() != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("startTime"), f.getDate().atStartOfDay()));
                predicates.add(cb.lessThan(root.get("startTime"), f.getDate().plusDays(1).atStartOfDay()));
            }
            if (f.getFromDate() != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("startTime"), f.getFromDate().atStartOfDay()));
            }
            if (f.getToDate() != null) {
                predicates.add(cb.lessThan(root.get("startTime"), f.getToDate().plusDays(1).atStartOfDay()));
            }
            if (f.getKeyword() != null && !f.getKeyword().isBlank()) {
                String pattern = likePattern(f.getKeyword());
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("movie").get("title")), pattern, '\\'),
                        cb.like(cb.lower(root.get("room").get("name")), pattern, '\\')));
            }
            if (f.getLanguage() != null && !f.getLanguage().isBlank()) {
                predicates.add(cb.like(cb.lower(root.get("movie").get("language")), likePattern(f.getLanguage()), '\\'));
            }
            if (f.getStatus() != null) {
                predicates.add(cb.equal(root.get("status"), f.getStatus()));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }

    private String likePattern(String raw) {
        String escaped = raw.trim().toLowerCase()
                .replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
        return "%" + escaped + "%";
    }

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
