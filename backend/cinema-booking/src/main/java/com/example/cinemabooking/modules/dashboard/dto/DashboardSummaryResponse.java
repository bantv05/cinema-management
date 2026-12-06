package com.example.cinemabooking.modules.dashboard.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.math.BigDecimal;

@Getter
@AllArgsConstructor
public class DashboardSummaryResponse {

    private BigDecimal totalRevenue;
    private long ticketsSold;
    private long totalUsers;
    private double occupancyRate;
}
