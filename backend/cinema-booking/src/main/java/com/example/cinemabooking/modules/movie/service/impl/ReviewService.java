package com.example.cinemabooking.modules.movie.service.impl;

import com.example.cinemabooking.modules.movie.dto.ReviewResponse;
import com.example.cinemabooking.modules.movie.entity.Review;
import com.example.cinemabooking.modules.movie.repository.IReviewRepository;
import com.example.cinemabooking.modules.movie.service.IReviewService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ReviewService implements IReviewService {

    private final IReviewRepository reviewRepository;

    @Override
    @Transactional(readOnly = true)
    public List<ReviewResponse> getReviewsByMovieId(Long movieId) {
        List<Review> reviews = reviewRepository.findByMovieIdWithUser(movieId);
        return reviews.stream()
                .map(r -> ReviewResponse.builder()
                        .id(r.getId())
                        .movieId(r.getMovie().getId())
                        .userId(r.getUser().getId())
                        .userFullName(r.getUser().getFullName())
                        .userAvatarUrl(r.getUser().getAvatarUrl())
                        .rating(r.getRating())
                        .comment(r.getComment())
                        .createdAt(r.getCreatedAt())
                        .build())
                .toList();
    }
}
