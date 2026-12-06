package com.example.cinemabooking.modules.dashboard.service;

import com.example.cinemabooking.modules.dashboard.dto.DailyPointResponse;
import com.example.cinemabooking.modules.dashboard.dto.DashboardRange;
import com.example.cinemabooking.modules.dashboard.dto.DashboardSummaryResponse;
import com.example.cinemabooking.modules.dashboard.dto.RecentActivityResponse;
import com.example.cinemabooking.modules.dashboard.dto.TopMovieResponse;

import java.util.List;

public interface IDashboardService {

    DashboardSummaryResponse getSummary(DashboardRange range);

    List<DailyPointResponse> getDaily(DashboardRange range);

    List<TopMovieResponse> getTopMovies(DashboardRange range, int limit);

    List<RecentActivityResponse> getRecentActivities(int limit);
}
