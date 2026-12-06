package com.example.cinemabooking.modules.dashboard.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
public class RecentActivityResponse {

    public enum Type { BOOKING_PAID, BOOKING_CANCELLED, USER_REGISTERED, SHOWTIME_CREATED }

    private String key;
    private Type type;
    private String description;
    private LocalDateTime createdAt;
}
