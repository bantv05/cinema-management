package com.example.cinemabooking.modules.cinema.dto;

import com.example.cinemabooking.common.enums.ActiveStatus;
import lombok.AllArgsConstructor;
import lombok.Getter;

/** Du lieu rap tra ve cho client. */
@Getter
@AllArgsConstructor
public class CinemaResponse {

    private Long id;
    private String name;
    private String address;
    private String city;
    private String hotline;
    private ActiveStatus status;
}
