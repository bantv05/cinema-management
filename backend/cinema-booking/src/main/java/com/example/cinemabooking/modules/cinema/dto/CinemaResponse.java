package com.example.cinemabooking.modules.cinema.dto;

import com.example.cinemabooking.common.enums.ActiveStatus;
import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class CinemaResponse {

    private Long id;
    private String name;
    private String address;
    private String city;
    private String hotline;
    private ActiveStatus status;
    private Double latitude;
    private Double longitude;
}
