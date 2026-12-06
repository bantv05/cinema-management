import { AxiosError } from "axios";
import { apiClient, unwrap, type ApiResponse } from "@/lib/apiClient";

export const isMissingEndpoint = (error: unknown) =>
  error instanceof AxiosError && (error.response?.status === 404 || error.response?.status === 405);

export interface SeatCell {
  seatRow: string;
  seatColumn: number;
  seatSpan?: number;
  seatTypeId: number | null;
  isAisle: boolean;
}

export interface SeatMap {
  roomId: number;
  totalRows: number;
  totalColumns: number;
  seats: SeatCell[];
}

export interface SeatMapRequest {
  totalRows: number;
  totalColumns: number;
  seats: SeatCell[];
}

export const seatMapApiService = {
  // Lấy sơ đồ ghế hiện tại của phòng
  get: (roomId: number) => unwrap(apiClient.get<ApiResponse<SeatMap>>(`/rooms/${roomId}/seats`)),

  // Lưu lại sơ đồ ghế sau khi chỉnh sửa
  save: (roomId: number, body: SeatMapRequest) =>
    unwrap(apiClient.put<ApiResponse<SeatMap>>(`/rooms/${roomId}/seats`, body)),
};
