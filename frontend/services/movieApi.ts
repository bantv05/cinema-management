import { apiClient, unwrap, type ApiResponse, type PageResponse } from "@/lib/apiClient";
import type { Category } from "./categoryApi";

export type MovieStatus = "COMING_SOON" | "NOW_SHOWING" | "ENDED" | "INACTIVE";

export const MOVIE_STATUS_LABEL: Record<MovieStatus, string> = {
  COMING_SOON: "Sắp chiếu",
  NOW_SHOWING: "Đang chiếu",
  ENDED: "Ngừng chiếu",
  INACTIVE: "Tạm ẩn",
};

export interface Movie {
  id: number;
  title: string;
  description: string | null;
  durationMinutes: number;
  releaseDate: string;
  endDate: string | null;
  posterUrl: string | null;
  trailerUrl: string | null;
  director: string | null;
  castList: string | null;
  language: string | null;
  subtitle: string | null;
  ageRating: string | null;
  averageRating: number;
  status: MovieStatus;
  categories: Category[];
}

export interface MovieRequest {
  title: string;
  description?: string | null;
  durationMinutes: number;
  releaseDate: string;
  endDate?: string | null;
  posterUrl?: string | null;
  trailerUrl?: string | null;
  director?: string | null;
  castList?: string | null;
  language?: string | null;
  subtitle?: string | null;
  ageRating?: string | null;
  status?: MovieStatus | null;
  categoryIds: number[];
}

export interface MovieQuery {
  status?: MovieStatus;
  keyword?: string;
  page?: number;
  size?: number;
}

export interface ReviewResponse {
  id: number;
  movieId: number;
  userId: number;
  userFullName: string;
  userAvatarUrl: string | null;
  rating: number;
  comment: string;
  createdAt: string;
}

export const movieApiService = {
  // Lấy danh sách phim có lọc trạng thái, tìm kiếm và phân trang
  getMovies: (query: MovieQuery = {}) =>
    unwrap(
      apiClient.get<ApiResponse<PageResponse<Movie>>>("/movies", {
        params: {
          status: query.status || undefined,
          keyword: query.keyword?.trim() || undefined,
          page: query.page ?? 0,
          size: query.size ?? 10,
        },
      }),
    ),

  // Lấy thông tin chi tiết 1 phim
  getById: (id: number) => unwrap(apiClient.get<ApiResponse<Movie>>(`/movies/${id}`)),

  // Lấy danh sách bình luận/đánh giá của phim
  getReviews: (movieId: number) =>
    unwrap(apiClient.get<ApiResponse<ReviewResponse[]>>(`/movies/${movieId}/reviews`)),

  // Tạo phim mới
  create: (body: MovieRequest) => unwrap(apiClient.post<ApiResponse<Movie>>("/movies", body)),

  // Cập nhật thông tin phim
  update: (id: number, body: MovieRequest) => unwrap(apiClient.put<ApiResponse<Movie>>(`/movies/${id}`, body)),

  // Ngừng chiếu phim
  remove: (id: number) => unwrap(apiClient.delete<ApiResponse<null>>(`/movies/${id}`)),
};
