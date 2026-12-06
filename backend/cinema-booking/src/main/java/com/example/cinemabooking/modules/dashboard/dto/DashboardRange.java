package com.example.cinemabooking.modules.dashboard.dto;

import com.example.cinemabooking.common.exception.BadRequestException;

import java.time.LocalDate;
import java.time.LocalDateTime;

public enum DashboardRange {
    LAST_7_DAYS("7d"),
    THIS_MONTH("month"),
    THIS_YEAR("year");

    private final String value;

    DashboardRange(String value) {
        this.value = value;
    }

    public static DashboardRange fromValue(String value) {
        for (DashboardRange range : values()) {
            if (range.value.equalsIgnoreCase(value)) {
                return range;
            }
        }
        throw new BadRequestException("range phải là một trong: 7d, month, year");
    }

    public LocalDate startDate(LocalDate today) {
        return switch (this) {
            case LAST_7_DAYS -> today.minusDays(6);
            case THIS_MONTH -> today.withDayOfMonth(1);
            case THIS_YEAR -> today.withDayOfYear(1);
        };
    }

    public LocalDateTime from(LocalDate today) {
        return startDate(today).atStartOfDay();
    }

    public LocalDateTime to(LocalDate today) {
        return today.plusDays(1).atStartOfDay();
    }

    public boolean groupByMonth() {
        return this == THIS_YEAR;
    }
}
