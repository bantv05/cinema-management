import { apiClient, unwrap, type ApiResponse } from "@/lib/apiClient";

export type DashboardRange = "7d" | "month" | "year";

export const DASHBOARD_RANGE_LABEL: Record<DashboardRange, string> = {
  "7d": "7 ngày",
  month: "Tháng này",
  year: "Năm nay",
};

export interface DashboardSummary {
  totalRevenue: number;
  ticketsSold: number;
  totalUsers: number;
  occupancyRate: number;
}

export interface DailyPoint {
  date: string;
  revenue: number;
  tickets: number;
}

export interface TopMovie {
  movieId: number;
  title: string;
  ticketsSold: number;
  revenue: number;
}

export type ActivityType = "BOOKING_PAID" | "BOOKING_CANCELLED" | "USER_REGISTERED" | "SHOWTIME_CREATED";

export interface RecentActivity {
  key: string;
  type: ActivityType;
  description: string;
  createdAt: string;
}

export const dashboardApiService = {
  // Lấy số liệu tổng quan theo khoảng thời gian
  getSummary: (range: DashboardRange) =>
    unwrap(apiClient.get<ApiResponse<DashboardSummary>>("/admin/dashboard/summary", { params: { range } })),

  // Lấy doanh thu từng ngày cho biểu đồ
  getDaily: (range: DashboardRange) =>
    unwrap(apiClient.get<ApiResponse<DailyPoint[]>>("/admin/dashboard/daily", { params: { range } })),

  // Lấy top phim doanh thu cao
  getTopMovies: (range: DashboardRange, limit = 5) =>
    unwrap(apiClient.get<ApiResponse<TopMovie[]>>("/admin/dashboard/top-movies", { params: { range, limit } })),

  // Lấy danh sách hoạt động gần đây
  getRecentActivities: (limit = 8) =>
    unwrap(apiClient.get<ApiResponse<RecentActivity[]>>("/admin/dashboard/recent-activities", { params: { limit } })),
};
