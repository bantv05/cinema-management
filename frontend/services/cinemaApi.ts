import { apiClient, unwrap, type ApiResponse } from "@/lib/apiClient";

export type CinemaStatus = "ACTIVE" | "INACTIVE";

export const CINEMA_STATUS_LABEL: Record<CinemaStatus, string> = {
  ACTIVE: "Hoạt động",
  INACTIVE: "Ngừng hoạt động",
};

export interface Cinema {
  id: number;
  name: string;
  address: string;
  city: string;
  hotline: string | null;
  status: CinemaStatus;
  latitude?: number | null;
  longitude?: number | null;
}

export interface CinemaRequest {
  name: string;
  address: string;
  city?: string | null;
  hotline?: string | null;
  status?: CinemaStatus;
  latitude?: number | null;
  longitude?: number | null;
}

export const cinemaApiService = {
  // Lấy danh sách rạp chiếu
  getAll: (status?: CinemaStatus) =>
    unwrap(
      apiClient.get<ApiResponse<Cinema[]>>("/cinemas", {
        params: { status: status || undefined },
      }),
    ),

  // Lấy chi tiết 1 rạp
  getById: (id: number) =>
    unwrap(apiClient.get<ApiResponse<Cinema>>(`/cinemas/${id}`)),

  // Tạo rạp mới
  create: (body: CinemaRequest) =>
    unwrap(apiClient.post<ApiResponse<Cinema>>("/cinemas", body)),

  // Cập nhật thông tin rạp
  update: (id: number, body: CinemaRequest) =>
    unwrap(apiClient.put<ApiResponse<Cinema>>(`/cinemas/${id}`, body)),

  // Xóa rạp
  delete: (id: number) =>
    unwrap(apiClient.delete<ApiResponse<null>>(`/cinemas/${id}`)),
};
