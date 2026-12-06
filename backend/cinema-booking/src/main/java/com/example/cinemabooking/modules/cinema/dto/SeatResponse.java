package com.example.cinemabooking.modules.cinema.dto;

import com.example.cinemabooking.common.enums.ActiveStatus;
import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class SeatResponse {

    private Long id;
    private String seatRow;
    private Integer seatColumn;
    private Integer seatSpan;
    private Long seatTypeId;
    private String seatTypeName;
    private String colorCode;
    private Boolean isAisle;
    private ActiveStatus status;
}
