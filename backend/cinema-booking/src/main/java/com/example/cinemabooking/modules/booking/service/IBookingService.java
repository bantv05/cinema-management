package com.example.cinemabooking.modules.booking.service;

import com.example.cinemabooking.common.dto.PageResponse;
import com.example.cinemabooking.common.enums.BookingStatus;
import com.example.cinemabooking.modules.booking.dto.AdminBookingDetailResponse;
import com.example.cinemabooking.modules.booking.dto.AdminBookingFilter;
import com.example.cinemabooking.modules.booking.dto.AdminBookingResponse;
import com.example.cinemabooking.modules.booking.dto.BookingResponse;
import com.example.cinemabooking.modules.booking.dto.CreateBookingRequest;
import com.example.cinemabooking.modules.booking.entity.Booking;
import org.springframework.data.domain.Pageable;

import java.util.Collection;

public interface IBookingService {

    PageResponse<AdminBookingResponse> getAdminBookings(AdminBookingFilter filter, Pageable pageable);

    AdminBookingDetailResponse getAdminBookingDetail(Long bookingId);

    BookingResponse createBooking(Long userId, CreateBookingRequest request);

    PageResponse<BookingResponse> getMyBookings(Long userId, BookingStatus status, Pageable pageable);

    BookingResponse getMyBooking(Long userId, Long bookingId);

    void cancelBooking(Long userId, Long bookingId);

    int expireOverdueBookings();

    void expireBookings(Collection<Booking> bookings);
}
