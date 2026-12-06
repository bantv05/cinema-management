package com.example.cinemabooking.modules.booking.service.impl;

import com.example.cinemabooking.common.enums.BookingStatus;
import com.example.cinemabooking.common.enums.PaymentMethod;
import com.example.cinemabooking.common.enums.PaymentStatus;
import com.example.cinemabooking.common.enums.ShowtimeSeatStatus;
import com.example.cinemabooking.common.enums.ShowtimeStatus;
import com.example.cinemabooking.common.exception.BadRequestException;
import com.example.cinemabooking.common.exception.ResourceNotFoundException;
import com.example.cinemabooking.modules.booking.dto.PaymentResultResponse;
import com.example.cinemabooking.modules.booking.dto.PaymentStatusResponse;
import com.example.cinemabooking.modules.booking.dto.PaymentUrlResponse;
import com.example.cinemabooking.modules.booking.dto.VnpayCallbackResult;
import com.example.cinemabooking.modules.booking.entity.Booking;
import com.example.cinemabooking.modules.booking.entity.BookingSeat;
import com.example.cinemabooking.modules.booking.entity.Payment;
import com.example.cinemabooking.modules.booking.entity.Ticket;
import com.example.cinemabooking.modules.booking.repository.IBookingRepository;
import com.example.cinemabooking.modules.booking.repository.IBookingSeatRepository;
import com.example.cinemabooking.modules.booking.repository.IPaymentRepository;
import com.example.cinemabooking.modules.booking.repository.ISeatHoldRepository;
import com.example.cinemabooking.modules.booking.repository.ITicketRepository;
import com.example.cinemabooking.modules.booking.service.BookingCodes;
import com.example.cinemabooking.modules.booking.service.IBookingService;
import com.example.cinemabooking.modules.booking.service.IPaymentService;
import com.example.cinemabooking.modules.booking.service.VnpayClient;
import com.example.cinemabooking.modules.showtime.entity.Showtime;
import com.example.cinemabooking.modules.showtime.entity.ShowtimeSeat;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PaymentService implements IPaymentService {

    private final IBookingRepository bookingRepository;
    private final IBookingSeatRepository bookingSeatRepository;
    private final IPaymentRepository paymentRepository;
    private final ITicketRepository ticketRepository;
    private final ISeatHoldRepository seatHoldRepository;
    private final IBookingService bookingService;
    private final VnpayClient vnpayClient;
    private final com.example.cinemabooking.modules.booking.service.SeatWebSocketPublisher seatWebSocketPublisher;
    private final EmailTicketService emailTicketService;

    // Khóa đơn và kiểm tra ghế còn trống trước khi sinh URL thanh toán VNPay
    @Override
    @Transactional
    public PaymentUrlResponse createVnpayPayment(Long userId, Long bookingId, String bankCode, String ipAddress) {
        Booking booking = bookingRepository.lockById(bookingId)
                .filter(b -> b.getUser().getId().equals(userId))
                .orElseThrow(() -> new ResourceNotFoundException("Đơn đặt vé", bookingId));
        LocalDateTime now = LocalDateTime.now();
        if (booking.getStatus() != BookingStatus.PENDING) {
            throw new BadRequestException("Đơn không ở trạng thái chờ thanh toán");
        }
        if (!booking.getExpiredAt().isAfter(now)) {
            throw new BadRequestException("Đơn đã hết hạn thanh toán");
        }
        Showtime showtime = booking.getShowtime();
        if (showtime.getStatus() != ShowtimeStatus.SCHEDULED || !showtime.getStartTime().isAfter(now)) {
            throw new BadRequestException("Suất chiếu không còn mở bán");
        }

        List<BookingSeat> bookingSeats = bookingSeatRepository.findWithSeatByBookingIds(List.of(booking.getId()));
        if (bookingSeats.isEmpty()) {
            throw new BadRequestException("Đơn đặt vé không có ghế hợp lệ, vui lòng chọn lại ghế");
        }
        String alreadyBooked = bookingSeats.stream()
                .map(BookingSeat::getShowtimeSeat)
                .filter(ss -> ss.getStatus() == ShowtimeSeatStatus.BOOKED)
                .map(ss -> ss.getSeat().getSeatRow() + ss.getSeat().getSeatColumn())
                .collect(Collectors.joining(", "));
        if (!alreadyBooked.isEmpty()) {
            throw new BadRequestException("Ghế " + alreadyBooked + " đã được khách hàng khác thanh toán trước, vui lòng chọn ghế khác");
        }

        paymentRepository.failPendingByBookingIds(List.of(booking.getId()));

        String txnRef = booking.getBookingCode() + String.format("%02d", paymentRepository.countByBookingId(booking.getId()) + 1);
        Payment payment = new Payment();
        payment.setBooking(bookingRepository.getReferenceById(booking.getId()));
        payment.setAmount(booking.getTotalAmount());
        payment.setMethod(PaymentMethod.VNPAY);
        payment.setStatus(PaymentStatus.PENDING);
        payment.setTxnRef(txnRef);
        paymentRepository.save(payment);

        String url = vnpayClient.buildPaymentUrl(txnRef, booking.getTotalAmount(),
                "Thanh toan don ve " + booking.getBookingCode(), bankCode, ipAddress, now, booking.getExpiredAt());
        return new PaymentUrlResponse(payment.getId(), booking.getId(), url, booking.getExpiredAt());
    }

    @Override
    @Transactional
    public PaymentUrlResponse createVnpayPayment(Long userId, Long bookingId, String ipAddress) {
        return createVnpayPayment(userId, bookingId, null, ipAddress);
    }

    // Xử lý callback từ cả IPN và Return URL của VNPay (chống xử lý trùng bằng khóa đơn)
    @Override
    @Transactional
    public VnpayCallbackResult handleVnpayCallback(Map<String, String> params) {
        if (!vnpayClient.verifySignature(params)) {
            log.warn("VNPay callback sai chu ky, txnRef={}", params.get("vnp_TxnRef"));
            return new VnpayCallbackResult("97", "Invalid signature", null);
        }
        String txnRef = params.get("vnp_TxnRef");
        Optional<Long> bookingId = txnRef == null ? Optional.empty() : paymentRepository.findBookingIdByTxnRef(txnRef);
        if (bookingId.isEmpty()) {
            return new VnpayCallbackResult("01", "Order not found", null);
        }
        Booking booking = bookingRepository.lockById(bookingId.get()).orElseThrow();
        Payment payment = paymentRepository.findByTxnRef(txnRef).orElseThrow();

        if (!VnpayClient.toVnpayAmount(payment.getAmount()).equals(params.get("vnp_Amount"))) {
            log.warn("VNPay callback sai so tien, txnRef={}, amount={}", txnRef, params.get("vnp_Amount"));
            return new VnpayCallbackResult("04", "Invalid amount", result(booking, payment));
        }
        if (payment.getStatus() != PaymentStatus.PENDING) {
            if (isPaid(params) && payment.getStatus() == PaymentStatus.FAILED) {
                log.error("VNPay bao thanh cong cho payment da FAILED, can hoan tien: txnRef={}, transactionNo={}",
                        txnRef, params.get("vnp_TransactionNo"));
            }
            return new VnpayCallbackResult("02", "Order already confirmed", result(booking, payment));
        }

        LocalDateTime now = LocalDateTime.now();
        payment.setTransactionId(params.get("vnp_TransactionNo"));
        if (!isPaid(params)) {
            if (booking.getStatus() == BookingStatus.PAID) {
                return new VnpayCallbackResult("02", "Order already confirmed", result(booking, payment));
            }

            payment.setStatus(PaymentStatus.FAILED);

            if (booking.getStatus() == BookingStatus.PENDING) {
                Long userId = booking.getUser().getId();
                seatHoldRepository.releaseForBooking(booking.getId(), userId);
                bookingSeatRepository.deleteByBookingIds(List.of(booking.getId()));
                bookingRepository.updateStatus(List.of(booking.getId()), BookingStatus.CANCELLED);
                booking.setStatus(BookingStatus.CANCELLED);
                log.info("VNPay payment failed/cancelled for booking {}", booking.getBookingCode());
            }

            return new VnpayCallbackResult("00", "Payment failed or cancelled", result(booking, payment));
        }

        Long userId = booking.getUser().getId();
        Long showtimeId = booking.getShowtime() != null ? booking.getShowtime().getId() : null;

        if (booking.getStatus() == BookingStatus.PAID) {
            return new VnpayCallbackResult("02", "Order already confirmed", result(booking, payment));
        }

        List<BookingSeat> bSeats = bookingSeatRepository.findWithSeatByBookingIds(List.of(booking.getId()));
        if (booking.getStatus() != BookingStatus.PENDING || bSeats.isEmpty()) {
            log.error("VNPay thanh toan thanh cong nhung don khong con hop le, can hoan tien: booking={}, txnRef={}",
                    booking.getBookingCode(), txnRef);
            payment.setStatus(PaymentStatus.FAILED);
            if (booking.getStatus() == BookingStatus.PENDING) {
                bookingService.expireBookings(List.of(booking));
                booking.setStatus(BookingStatus.EXPIRED);
            }
            return new VnpayCallbackResult("09", "Đơn đặt vé đã hết hạn hoặc không còn hợp lệ", result(booking, payment));
        }

        // Khóa bi quan danh sách ghế theo id tăng dần: ai thanh toán xong trước sẽ nhận ghế trước
        List<Long> seatIds = bSeats.stream().map(bs -> bs.getShowtimeSeat().getId()).toList();
        List<ShowtimeSeat> lockedSeats = seatHoldRepository.lockByIds(seatIds);

        String takenSeats = lockedSeats.stream()
                .filter(ss -> ss.getStatus() == ShowtimeSeatStatus.BOOKED)
                .map(ss -> ss.getSeat().getSeatRow() + ss.getSeat().getSeatColumn())
                .collect(Collectors.joining(", "));

        if (lockedSeats.size() != seatIds.size() || !takenSeats.isEmpty()) {
            log.error("VNPay thanh toan sau: ghe [{}] da duoc nguoi khac dat truoc, can hoan tien cho booking={}, txnRef={}",
                    takenSeats, booking.getBookingCode(), txnRef);
            payment.setStatus(PaymentStatus.FAILED);
            bookingSeatRepository.deleteByBookingIds(List.of(booking.getId()));
            bookingRepository.updateStatus(List.of(booking.getId()), BookingStatus.CANCELLED);
            booking.setStatus(BookingStatus.CANCELLED);
            String conflictMsg = takenSeats.isEmpty()
                    ? "Ghế bạn chọn không còn khả dụng, vui lòng chọn ghế khác."
                    : "Rất tiếc, ghế " + takenSeats + " đã được khách hàng khác thanh toán trước. Vui lòng chọn ghế khác!";
            return new VnpayCallbackResult("09", conflictMsg,
                    new PaymentResultResponse(booking.getId(), booking.getBookingCode(), showtimeId, BookingStatus.CANCELLED, PaymentStatus.FAILED));
        }

        payment.setStatus(PaymentStatus.SUCCESS);
        payment.setPaidAt(now);
        for (ShowtimeSeat ss : lockedSeats) {
            ss.setStatus(ShowtimeSeatStatus.BOOKED);
            ss.setLockedByUser(booking.getUser());
            ss.setLockedAt(now);
            ss.setLockExpireAt(null);
        }
        booking.setStatus(BookingStatus.PAID);
        booking.setPaidAt(now);
        paymentRepository.flush();

        issueTickets(booking.getId(), now);
        cancelCompetingPendingBookings(seatIds, booking.getId());

        if (!lockedSeats.isEmpty() && showtimeId != null) {
            seatWebSocketPublisher.publishSeatBooked(showtimeId, userId, lockedSeats);
        }

        emailTicketService.sendTicketConfirmationEmail(booking.getId(), txnRef);

        return new VnpayCallbackResult("00", "Confirm Success",
                new PaymentResultResponse(booking.getId(), booking.getBookingCode(), showtimeId, BookingStatus.PAID, PaymentStatus.SUCCESS));
    }

    // Hủy các đơn PENDING khác có chứa ghế vừa được thanh toán thành công
    private void cancelCompetingPendingBookings(List<Long> seatIds, Long paidBookingId) {
        if (seatIds == null || seatIds.isEmpty()) {
            return;
        }
        List<Long> competingIds = bookingSeatRepository.findBookingIdsBySeatIdsAndStatusExcluding(
                seatIds, paidBookingId, BookingStatus.PENDING);
        if (competingIds.isEmpty()) {
            return;
        }
        paymentRepository.failPendingByBookingIds(competingIds);
        bookingSeatRepository.deleteByBookingIds(competingIds);
        bookingRepository.updateStatus(competingIds, BookingStatus.CANCELLED);
        log.info("Cancelled {} competing pending booking(s) after booking {} paid", competingIds.size(), paidBookingId);
    }

    private void issueTickets(Long bookingId, LocalDateTime issuedAt) {
        List<BookingSeat> seats = bookingSeatRepository.findWithSeatByBookingIds(List.of(bookingId));
        List<Ticket> tickets = seats.stream().map(bs -> {
            Ticket ticket = new Ticket();
            ticket.setBookingSeat(bs);
            ticket.setTicketCode(BookingCodes.ticketCode());
            ticket.setIssuedAt(issuedAt);
            return ticket;
        }).toList();
        ticketRepository.saveAll(tickets);
    }

    private boolean isPaid(Map<String, String> params) {
        return VnpayClient.SUCCESS_CODE.equals(params.get("vnp_ResponseCode"))
                && VnpayClient.SUCCESS_CODE.equals(params.get("vnp_TransactionStatus"));
    }

    private PaymentResultResponse result(Booking booking, Payment payment) {
        Long showtimeId = booking.getShowtime() != null ? booking.getShowtime().getId() : null;
        return new PaymentResultResponse(booking.getId(), booking.getBookingCode(), showtimeId, booking.getStatus(), payment.getStatus());
    }

    @Override
    public PaymentStatusResponse getPaymentStatus(Long userId, Long paymentId) {
        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ResourceNotFoundException("Giao dịch thanh toán", paymentId));
        Booking booking = payment.getBooking();
        if (!booking.getUser().getId().equals(userId)) {
            throw new ResourceNotFoundException("Giao dịch thanh toán", paymentId);
        }
        return new PaymentStatusResponse(
                payment.getId(),
                booking.getId(),
                payment.getStatus(),
                booking.getStatus(),
                payment.getAmount(),
                payment.getTransactionId()
        );
    }

    @Override
    public PaymentStatusResponse getPaymentStatusByBookingId(Long userId, Long bookingId) {
        Booking booking = bookingRepository.findById(bookingId)
                .filter(b -> b.getUser().getId().equals(userId))
                .orElseThrow(() -> new ResourceNotFoundException("Đơn đặt vé", bookingId));
        Payment payment = paymentRepository.findTopByBookingIdOrderByCreatedAtDesc(bookingId).orElse(null);
        return new PaymentStatusResponse(
                payment != null ? payment.getId() : null,
                booking.getId(),
                payment != null ? payment.getStatus() : PaymentStatus.PENDING,
                booking.getStatus(),
                payment != null ? payment.getAmount() : booking.getTotalAmount(),
                payment != null ? payment.getTransactionId() : null
        );
    }

    @Override
    @Transactional
    public PaymentResultResponse confirmQrPayment(Long userId, Long bookingId) {
        Booking booking = bookingRepository.lockById(bookingId)
                .filter(b -> b.getUser().getId().equals(userId))
                .orElseThrow(() -> new ResourceNotFoundException("Đơn đặt vé", bookingId));

        if (booking.getStatus() == BookingStatus.PAID) {
            Long showtimeId = booking.getShowtime() != null ? booking.getShowtime().getId() : null;
            return new PaymentResultResponse(booking.getId(), booking.getBookingCode(), showtimeId, BookingStatus.PAID, PaymentStatus.SUCCESS);
        }

        LocalDateTime now = LocalDateTime.now();
        if (booking.getStatus() != BookingStatus.PENDING) {
            throw new BadRequestException("Đơn không ở trạng thái chờ thanh toán");
        }
        if (!booking.getExpiredAt().isAfter(now)) {
            throw new BadRequestException("Đơn đã hết hạn thanh toán");
        }

        List<BookingSeat> bSeats = bookingSeatRepository.findWithSeatByBookingIds(List.of(booking.getId()));
        if (bSeats.isEmpty()) {
            throw new BadRequestException("Đơn đặt vé không có ghế hợp lệ");
        }

        // Khóa bi quan danh sách ghế theo id tăng dần: ai thanh toán xong trước sẽ nhận ghế trước
        List<Long> seatIds = bSeats.stream().map(bs -> bs.getShowtimeSeat().getId()).toList();
        List<ShowtimeSeat> lockedSeats = seatHoldRepository.lockByIds(seatIds);
        String takenSeats = lockedSeats.stream()
                .filter(ss -> ss.getStatus() == ShowtimeSeatStatus.BOOKED)
                .map(ss -> ss.getSeat().getSeatRow() + ss.getSeat().getSeatColumn())
                .collect(Collectors.joining(", "));
        if (lockedSeats.size() != seatIds.size() || !takenSeats.isEmpty()) {
            throw new BadRequestException("Ghế " + takenSeats + " đã được khách hàng khác thanh toán trước, vui lòng chọn ghế khác");
        }

        String txnRef = booking.getBookingCode() + "QR" + String.format("%02d", paymentRepository.countByBookingId(booking.getId()) + 1);
        Payment payment = new Payment();
        payment.setBooking(booking);
        payment.setAmount(booking.getTotalAmount());
        payment.setMethod(PaymentMethod.VNPAY);
        payment.setStatus(PaymentStatus.SUCCESS);
        payment.setTxnRef(txnRef);
        payment.setTransactionId("QR_" + System.currentTimeMillis());
        payment.setPaidAt(now);
        paymentRepository.save(payment);

        for (ShowtimeSeat ss : lockedSeats) {
            ss.setStatus(ShowtimeSeatStatus.BOOKED);
            ss.setLockedByUser(booking.getUser());
            ss.setLockedAt(now);
            ss.setLockExpireAt(null);
        }
        booking.setStatus(BookingStatus.PAID);
        booking.setPaidAt(now);
        paymentRepository.flush();

        issueTickets(booking.getId(), now);
        cancelCompetingPendingBookings(seatIds, booking.getId());

        Long showtimeId = booking.getShowtime() != null ? booking.getShowtime().getId() : null;
        if (!lockedSeats.isEmpty() && showtimeId != null) {
            seatWebSocketPublisher.publishSeatBooked(showtimeId, userId, lockedSeats);
        }

        emailTicketService.sendTicketConfirmationEmail(booking.getId(), txnRef);

        log.info("QR payment confirmed successfully for booking {}", booking.getBookingCode());
        return new PaymentResultResponse(booking.getId(), booking.getBookingCode(), showtimeId, BookingStatus.PAID, PaymentStatus.SUCCESS);
    }
}
