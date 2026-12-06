import { apiClient, unwrap, type ApiResponse } from "@/lib/apiClient";

export type RoomStatus = "ACTIVE" | "MAINTENANCE";

export const ROOM_STATUS_LABEL: Record<RoomStatus, string> = {
  ACTIVE: "Hoạt động",
  MAINTENANCE: "Bảo trì",
};

export interface Room {
  id: number;
  cinemaId: number;
  cinemaName: string;
  name: string;
  totalRows: number;
  totalColumns: number;
  totalSeats: number;
  status: RoomStatus;
}

export interface RoomRequest {
  cinemaId: number;
  name: string;
  totalRows: number;
  totalColumns: number;
  status?: RoomStatus;
}

export const ROOM_LIMITS = { maxRows: 26, maxColumns: 30 } as const;

export const roomApiService = {
  // Lấy danh sách phòng chiếu (có thể lọc theo rạp)
  getAll: (cinemaId?: number) =>
    unwrap(apiClient.get<ApiResponse<Room[]>>("/rooms", { params: { cinemaId: cinemaId || undefined } })),

  // Xem chi tiết 1 phòng
  getById: (id: number) => unwrap(apiClient.get<ApiResponse<Room>>(`/rooms/${id}`)),

  // Thêm phòng mới
  create: (body: RoomRequest) => unwrap(apiClient.post<ApiResponse<Room>>("/rooms", body)),

  // Cập nhật thông tin phòng
  update: (id: number, body: RoomRequest) => unwrap(apiClient.put<ApiResponse<Room>>(`/rooms/${id}`, body)),

  // Xóa phòng chiếu
  remove: (id: number) => unwrap(apiClient.delete<ApiResponse<null>>(`/rooms/${id}`)),
};
