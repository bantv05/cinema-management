package com.example.cinemabooking.modules.booking.repository;

import com.example.cinemabooking.modules.booking.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.Optional;

@Repository
public interface IPaymentRepository extends JpaRepository<Payment, Long> {

    Optional<Payment> findByTxnRef(String txnRef);

    @Query("SELECT p.booking.id FROM Payment p WHERE p.txnRef = :txnRef")
    Optional<Long> findBookingIdByTxnRef(@Param("txnRef") String txnRef);

    long countByBookingId(Long bookingId);

    Optional<Payment> findTopByBookingIdOrderByCreatedAtDesc(Long bookingId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            UPDATE Payment p SET p.status = com.example.cinemabooking.common.enums.PaymentStatus.FAILED
            WHERE p.booking.id IN :bookingIds
              AND p.status = com.example.cinemabooking.common.enums.PaymentStatus.PENDING
            """)
    int failPendingByBookingIds(@Param("bookingIds") Collection<Long> bookingIds);
}
