package com.example.cinemabooking.modules.movie.service;

import com.example.cinemabooking.modules.movie.dto.ReviewResponse;

import java.util.List;

public interface IReviewService {

    List<ReviewResponse> getReviewsByMovieId(Long movieId);
}
