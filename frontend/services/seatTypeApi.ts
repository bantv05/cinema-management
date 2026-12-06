import { apiClient, unwrap, type ApiResponse } from "@/lib/apiClient";

export interface SeatType {
  id: number;
  name: string;
  priceMultiplier: number;
  colorCode: string | null;
}

export const seatTypeApiService = {
  getAll: () => unwrap(apiClient.get<ApiResponse<SeatType[]>>("/seat-types")),
};
