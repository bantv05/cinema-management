package com.example.cinemabooking.modules.movie.scheduler;

import com.example.cinemabooking.modules.movie.service.IMovieService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class MovieStatusScheduler {

    private final IMovieService movieService;

    @Scheduled(cron = "0 1 0 * * *", zone = "Asia/Ho_Chi_Minh")
    public void updateMovieStatusesDaily() {
        try {
            log.info("Bat dau tac vu tu dong cap nhat trang thai phim hang ngay (00:01 Asia/Ho_Chi_Minh)");
            movieService.syncMovieStatuses();
            log.info("Hoan tat cap nhat trang thai phim tu dong");
        } catch (Exception e) {
            log.error("Loi khi tu dong cap nhat trang thai phim", e);
        }
    }
}
