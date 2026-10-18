package com.example.cinemabooking.modules.auth.repository;

import com.example.cinemabooking.modules.auth.entity.RefreshToken;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Optional;

@Repository
public interface IRefreshTokenRepository extends JpaRepository<RefreshToken, Long> {

    /** Lay kem User de tranh lazy loading ngoai transaction. */
    @Query("select r from RefreshToken r join fetch r.user where r.tokenHash = :tokenHash")
    Optional<RefreshToken> findByTokenHashWithUser(@Param("tokenHash") String tokenHash);

    /**
     * Xoa truc tiep bang 1 cau DELETE va tra ve so dong bi xoa.
     * Khi 2 request refresh cung 1 token chay dong thoi, chi 1 request xoa duoc (tra ve 1),
     * request con lai nhan 0 -> bi tu choi, tranh cap 2 cap token tu 1 refresh token.
     */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("delete from RefreshToken r where r.tokenHash = :tokenHash")
    int deleteByTokenHash(@Param("tokenHash") String tokenHash);

    /** Don token het han cua 1 user (goi khi dang nhap) de bang khong phinh ra. */
    @Modifying
    @Query("delete from RefreshToken r where r.user.id = :userId and r.expiryDate < :now")
    int deleteExpiredByUserId(@Param("userId") Long userId, @Param("now") LocalDateTime now);
}
