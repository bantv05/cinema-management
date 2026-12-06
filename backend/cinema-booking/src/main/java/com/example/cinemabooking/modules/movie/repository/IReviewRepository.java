package com.example.cinemabooking.modules.movie.repository;

import com.example.cinemabooking.modules.movie.entity.Review;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface IReviewRepository extends JpaRepository<Review, Long> {

    @Query("SELECT r FROM Review r JOIN FETCH r.user WHERE r.movie.id = :movieId ORDER BY r.createdAt DESC")
    List<Review> findByMovieIdWithUser(@Param("movieId") Long movieId);

    @Query("SELECT COALESCE(AVG(r.rating), 0.0) FROM Review r WHERE r.movie.id = :movieId")
    Double calculateAverageRatingByMovieId(@Param("movieId") Long movieId);

    long countByMovieId(Long movieId);
}
