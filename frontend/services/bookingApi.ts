import { apiClient, unwrap, type ApiResponse, type PageResponse } from "@/lib/apiClient";

export type BookingStatus = "PENDING" | "PAID" | "EXPIRED" | "CANCELLED";

export const BOOKING_STATUS_LABEL: Record<BookingStatus, string> = {
  PENDING: "Chờ thanh toán",
  PAID: "Đã thanh toán",
  EXPIRED: "Đã hết hạn",
  CANCELLED: "Đã hủy",
};

export const BOOKING_STATUS_BADGE: Record<
  BookingStatus,
  { label: string; bg: string; text: string; border: string; dot: string }
> = {
  PENDING: {
    label: "Chờ thanh toán",
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-200",
    dot: "bg-amber-500",
  },
  PAID: {
    label: "Đã thanh toán",
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-200",
    dot: "bg-emerald-500",
  },
  EXPIRED: {
    label: "Đã hết hạn",
    bg: "bg-gray-100",
    text: "text-gray-600",
    border: "border-gray-200",
    dot: "bg-gray-400",
  },
  CANCELLED: {
    label: "Đã hủy",
    bg: "bg-rose-50",
    text: "text-rose-700",
    border: "border-rose-200",
    dot: "bg-rose-500",
  },
};

export interface BookingSeatItem {
  showtimeSeatId: number;
  seatRow: string;
  seatColumn: number;
  seatTypeName: string;
  price: number;
  ticketCode?: string | null;
  isCheckedIn?: boolean | null;
}

export interface PaymentInfo {
  id: number;
  amount: number;
  method: string;
  txnRef?: string | null;
  transactionId?: string | null;
  status: string;
  paidAt?: string | null;
  createdAt: string;
}

export interface AdminBooking {
  id: number;
  bookingCode: string;
  userId?: number | null;
  customerName: string;
  customerEmail: string;
  customerPhone?: string | null;
  showtimeId: number;
  movieTitle: string;
  posterUrl?: string | null;
  cinemaName: string;
  roomName: string;
  startTime: string;
  status: BookingStatus;
  totalAmount: number;
  expiredAt?: string | null;
  paidAt?: string | null;
  createdAt: string;
  seatCount: number;
  seatCodes: string[];
}

export interface AdminBookingDetail extends AdminBooking {
  seats: BookingSeatItem[];
  payment?: PaymentInfo | null;
}

export interface AdminBookingFilterParams {
  search?: string;
  status?: BookingStatus;
  cinemaId?: number;
  startDate?: string;
  endDate?: string;
  page?: number;
  size?: number;
}

export interface HoldSeatRequest {
  showtimeId: number;
  showtimeSeatIds: number[];
}

export interface HeldSeatItem {
  showtimeSeatId: number;
  seatRow: string;
  seatColumn: number;
  seatTypeName: string;
  price: number;
}

export interface HoldSeatResponse {
  showtimeId: number;
  seats: HeldSeatItem[];
  totalAmount: number;
  expiresAt: string;
}

export interface CreateBookingResponse {
  id: number;
  bookingCode: string;
  showtimeId: number;
  movieTitle: string;
  posterUrl: string | null;
  cinemaName: string;
  roomName: string;
  startTime: string;
  status: BookingStatus;
  totalAmount: number;
  expiredAt?: string | null;
  paidAt?: string | null;
  createdAt?: string | null;
  seats: Array<{
    showtimeSeatId: number;
    seatRow: string;
    seatColumn: number;
    seatTypeName: string;
    price: number;
    ticketCode?: string | null;
    isCheckedIn?: boolean | null;
  }>;
}

export type MyBooking = CreateBookingResponse;

export interface MyBookingFilterParams {
  status?: BookingStatus;
  page?: number;
  size?: number;
}

export interface PaymentUrlResponse {
  paymentId?: number;
  bookingId?: number;
  paymentUrl: string;
  expiredAt?: string;
}

export interface PaymentStatusResponse {
  paymentId: number;
  bookingId: number;
  paymentStatus: "PENDING" | "SUCCESS" | "FAILED";
  bookingStatus: BookingStatus;
  amount: number;
  transactionCode?: string | null;
}

export interface PaymentResultResponse {
  bookingId: number;
  bookingCode: string;
  showtimeId?: number | null;
  bookingStatus: BookingStatus;
  paymentStatus: "PENDING" | "SUCCESS" | "FAILED";
}

export const bookingApiService = {
  // Giữ ghế tạm thời
  holdSeats: (body: HoldSeatRequest) =>
    unwrap(apiClient.post<ApiResponse<HoldSeatResponse>>("/bookings/holds", body)),

  // Bỏ giữ ghế của user trong suất chiếu
  releaseSeats: (showtimeId: number) =>
    unwrap(apiClient.delete<ApiResponse<null>>(`/bookings/holds/${showtimeId}`)),

  // Tạo đơn đặt vé mới (chưa khóa ghế trước khi thanh toán xong)
  createBooking: (body: { showtimeId: number; showtimeSeatIds?: number[] }) =>
    unwrap(apiClient.post<ApiResponse<CreateBookingResponse>>("/bookings", body)),

  // Lấy danh sách đơn đặt vé của user đang đăng nhập
  getMyBookings: (params?: MyBookingFilterParams) => {
    const cleanParams: Record<string, string | number> = {};
    if (params?.status) cleanParams.status = params.status;
    if (params?.page !== undefined) cleanParams.page = params.page;
    if (params?.size !== undefined) cleanParams.size = params.size;
    return unwrap(
      apiClient.get<ApiResponse<PageResponse<MyBooking>>>("/bookings", {
        params: cleanParams,
      })
    );
  },

  // Lấy chi tiết 1 đơn đặt vé của bản thân
  getMyBooking: (id: number) =>
    unwrap(apiClient.get<ApiResponse<CreateBookingResponse>>(`/bookings/${id}`)),

  // Tạo link thanh toán VNPay từ bookingId
  payWithVnpay: (bookingId: number, bankCode?: string) =>
    unwrap(
      apiClient.post<ApiResponse<PaymentUrlResponse>>(
        `/api/v1/payment/create-vnpay-url`,
        { bookingId, bankCode }
      )
    ),

  // Tạo link thanh toán VNPay từ bookingId hoặc showtimeId + danh sách ghế
  createVnpayUrl: (payload: {
    bookingId?: number;
    showtimeId?: number;
    seatIds?: number[];
    userId?: number;
    bankCode?: string;
  }) =>
    unwrap(
      apiClient.post<ApiResponse<PaymentUrlResponse>>("/api/v1/payment/create-vnpay-url", payload)
    ),

  // Xác nhận thanh toán qua QR
  confirmQrPayment: (bookingId: number) =>
    unwrap(apiClient.post<ApiResponse<PaymentResultResponse>>("/payments/qr/confirm", { bookingId })),

  // Hủy đơn đang chờ thanh toán
  cancelBooking: (bookingId: number) =>
    unwrap(apiClient.post<ApiResponse<null>>(`/bookings/${bookingId}/cancel`)),

  // Kiểm tra trạng thái giao dịch theo paymentId
  getPaymentStatus: (paymentId: number) =>
    unwrap(apiClient.get<ApiResponse<PaymentStatusResponse>>(`/payments/${paymentId}/status`)),

  // Kiểm tra trạng thái thanh toán mới nhất của đơn
  getPaymentStatusByBookingId: (bookingId: number) =>
    unwrap(apiClient.get<ApiResponse<PaymentStatusResponse>>(`/payments/booking/${bookingId}/status`)),

  // Lấy danh sách tất cả đơn đặt vé cho trang admin
  async getAll(params?: AdminBookingFilterParams): Promise<PageResponse<AdminBooking>> {
    const cleanParams: Record<string, string | number> = {};
    if (params) {
      if (params.search?.trim()) cleanParams.search = params.search.trim();
      if (params.status) cleanParams.status = params.status;
      if (params.cinemaId) cleanParams.cinemaId = params.cinemaId;
      if (params.startDate) cleanParams.startDate = params.startDate;
      if (params.endDate) cleanParams.endDate = params.endDate;
      if (params.page !== undefined) cleanParams.page = params.page;
      if (params.size !== undefined) cleanParams.size = params.size;
    }
    return unwrap(
      apiClient.get<ApiResponse<PageResponse<AdminBooking>>>("/admin/bookings", { params: cleanParams })
    );
  },

  async getById(id: number): Promise<AdminBookingDetail> {
    return unwrap(apiClient.get<ApiResponse<AdminBookingDetail>>(`/admin/bookings/${id}`));
  },
};
