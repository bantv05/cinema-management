package com.example.cinemabooking.modules.booking.entity;

import com.example.cinemabooking.common.entity.BaseEntity;
import com.example.cinemabooking.modules.showtime.entity.ShowtimeSeat;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(
        name = "booking_seats",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_booking_seats_booking_seat",
                columnNames = {"booking_id", "showtime_seat_id"}
        )
)
public class BookingSeat extends BaseEntity {
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "booking_id", nullable = false)
    private Booking booking;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "showtime_seat_id", nullable = false)
    private ShowtimeSeat showtimeSeat;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal price;
}
