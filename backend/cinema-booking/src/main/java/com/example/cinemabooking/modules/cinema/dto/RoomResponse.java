package com.example.cinemabooking.modules.cinema.dto;

import com.example.cinemabooking.common.enums.RoomStatus;
import lombok.AllArgsConstructor;
import lombok.Getter;

/** Du lieu phong chieu tra ve cho client (kem ten rap de hien thi, khong tra ca Entity Cinema). */
@Getter
@AllArgsConstructor
public class RoomResponse {

    private Long id;
    private Long cinemaId;
    private String cinemaName;
    private String name;
    private Integer totalRows;
    private Integer totalColumns;
    private Integer totalSeats;
    private RoomStatus status;
}
