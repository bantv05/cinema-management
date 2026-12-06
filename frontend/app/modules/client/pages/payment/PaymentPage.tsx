"use client";

import { useEffect, useState, useMemo, useRef, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Clock,
  CheckCircle2,
  Copy,
  Loader2,
  Ticket,
  AlertTriangle,
  RefreshCcw,
  CreditCard,
} from "lucide-react";
import {
  bookingApiService,
  type CreateBookingResponse,
  type PaymentStatusResponse,
} from "@/services/bookingApi";
import { getStoredUser } from "@/lib/auth/tokenStorage";
import { useSeatWebSocket, type SeatStatusEvent } from "@/hooks/useSeatWebSocket";
import { getErrorMessage } from "@/lib/apiClient";
import Loading from "../../components/Loading";
import ErrorState from "../../components/ErrorState";
import BookingSuccessModal from "../../components/BookingSuccessModal";
import BookingFailureModal from "../../components/BookingFailureModal";
import { notify } from "../../components/Notification";

interface PaymentPageProps {
  bookingId: string;
}

function formatMetizVND(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || amount === 0) return "0đ";
  return new Intl.NumberFormat("vi-VN").format(amount) + "đ";
}

function formatHHmm(iso: string | null | undefined): string {
  if (!iso) return "--:--";
  try {
    const d = new Date(iso);
    if (!isNaN(d.getTime())) {
      const h = String(d.getHours()).padStart(2, "0");
      const m = String(d.getMinutes()).padStart(2, "0");
      return `${h}:${m}`;
    }
    const t = iso.split("T")[1];
    return t ? t.slice(0, 5) : iso;
  } catch {
    return iso;
  }
}

function formatDateOnly(iso: string | null | undefined): string {
  if (!iso) return "--";
  try {
    const d = new Date(iso);
    if (!isNaN(d.getTime())) {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${y}-${m}-${day}`;
    }
    return iso.split("T")[0] || iso;
  } catch {
    return iso;
  }
}

export default function PaymentPage({ bookingId }: PaymentPageProps) {
  const router = useRouter();
  const idNumber = Number(bookingId);
  const isInvalid = isNaN(idNumber) || idNumber <= 0;

  const [booking, setBooking] = useState<CreateBookingResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(
    isInvalid ? "Mã đơn đặt vé không hợp lệ" : null,
  );

  const [isProcessing, setIsProcessing] = useState(false);
  const [isPaidSuccess, setIsPaidSuccess] = useState(false);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [isFailureModalOpen, setIsFailureModalOpen] = useState(false);
  const [failureTitle, setFailureTitle] = useState<string>("Thanh toán thất bại");
  const [failureMessage, setFailureMessage] = useState<string>("");
  const [isSeatConflict, setIsSeatConflict] = useState(false);

  const [remainingSeconds, setRemainingSeconds] = useState<number>(300);

  const pollingRef = useRef<NodeJS.Timeout | null>(null);
  const redirectTimerRef = useRef<NodeJS.Timeout | null>(null);
  const seatConflictHandledRef = useRef<boolean>(false);
  const manualBackRef = useRef<boolean>(false);

  useEffect(() => {
    if (isInvalid) return;

    let isMounted = true;

    async function fetchBookingDetail() {
      try {
        setLoading(true);
        const data = await bookingApiService.getMyBooking(idNumber);

        if (!isMounted) return;

        setBooking(data);

        if (data.status === "PAID") {
          setIsPaidSuccess(true);
        }

        if (data.expiredAt) {
          const diffInSeconds = Math.max(
            0,
            Math.floor((new Date(data.expiredAt).getTime() - Date.now()) / 1000),
          );
          setRemainingSeconds(diffInSeconds);
        }
      } catch (err: unknown) {
        if (!isMounted) return;
        setError(getErrorMessage(err, "Không tìm thấy thông tin đơn đặt vé này"));
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchBookingDetail();

    return () => {
      isMounted = false;
    };
  }, [idNumber, isInvalid]);

  // Thông báo ghế vừa bị người khác thanh toán và tự động chuyển về màn hình chọn ghế
  const triggerSeatConflictRedirect = useCallback(
    (takenLabels?: string, customMsg?: string) => {
      if (seatConflictHandledRef.current || manualBackRef.current) return;
      seatConflictHandledRef.current = true;

      if (pollingRef.current) clearInterval(pollingRef.current);

      const message =
        customMsg ||
        (takenLabels
          ? `Ghế ${takenLabels} vừa được khách hàng khác thanh toán trước. Hệ thống sẽ chuyển bạn về màn hình chọn ghế khác.`
          : "Ghế bạn chọn vừa được khách hàng khác thanh toán trước. Hệ thống sẽ chuyển bạn về màn hình chọn ghế khác.");

      setIsSeatConflict(true);
      setBooking((prev) => (prev ? { ...prev, status: "CANCELLED" } : prev));
      setFailureTitle("Ghế đã có người đặt");
      setFailureMessage(message);
      setIsFailureModalOpen(true);
      toast.error(message, { id: "seat-conflict", duration: 4000 });

      const targetShowtimeId = booking?.showtimeId;
      redirectTimerRef.current = setTimeout(() => {
        if (targetShowtimeId) {
          router.replace(`/booking/${targetShowtimeId}`);
        } else {
          router.replace("/showtimes");
        }
      }, 2500);
    },
    [booking?.showtimeId, router],
  );

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current);
    };
  }, []);

  // Lắng nghe WebSocket thời gian thực: nếu khách khác vừa thanh toán trùng ghế mình đang giữ thì báo và quay lại chọn ghế
  const handleWebSocketSeatEvent = useCallback(
    (event: SeatStatusEvent) => {
      if (!booking || isPaidSuccess || booking.status !== "PENDING") return;
      if (!event || event.eventType !== "SEAT_BOOKED") return;
      if (event.showtimeId !== booking.showtimeId) return;

      const currentUserId = getStoredUser<{ id: number }>()?.id;
      if (currentUserId && event.userId && currentUserId === event.userId) return;

      const bookedIds = new Set(event.seats.map((s) => s.showtimeSeatId));
      const conflictedSeats = (booking.seats || []).filter((s) =>
        bookedIds.has(s.showtimeSeatId),
      );
      if (conflictedSeats.length > 0) {
        const labels = conflictedSeats
          .map((s) => `${s.seatRow}${String(s.seatColumn).padStart(2, "0")}`)
          .join(", ");
        triggerSeatConflictRedirect(labels);
      }
    },
    [booking, isPaidSuccess, triggerSeatConflictRedirect],
  );

  useSeatWebSocket({
    showtimeId:
      booking && booking.status === "PENDING" && !isPaidSuccess
        ? booking.showtimeId
        : null,
    onSeatEvent: handleWebSocketSeatEvent,
    enabled: Boolean(booking && booking.status === "PENDING" && !isPaidSuccess),
  });

  useEffect(() => {
    if (isPaidSuccess || !booking || booking.status !== "PENDING" || remainingSeconds <= 0) {
      if (pollingRef.current) clearInterval(pollingRef.current);
      return;
    }

    pollingRef.current = setInterval(async () => {
      try {
        const statusRes: PaymentStatusResponse =
          await bookingApiService.getPaymentStatusByBookingId(booking.id);

        if (statusRes.bookingStatus === "PAID" || statusRes.paymentStatus === "SUCCESS") {
          setIsPaidSuccess(true);
          setIsSuccessModalOpen(true);
          notify.success("Thanh toán thành công", `Mã vé: ${booking.bookingCode}`);
          if (pollingRef.current) clearInterval(pollingRef.current);
        } else if (statusRes.bookingStatus === "CANCELLED") {
          const labels = (booking.seats || [])
            .map((s) => `${s.seatRow}${String(s.seatColumn).padStart(2, "0")}`)
            .join(", ");
          triggerSeatConflictRedirect(labels);
        } else if (
          statusRes.bookingStatus === "EXPIRED" ||
          statusRes.paymentStatus === "FAILED"
        ) {
          if (pollingRef.current) clearInterval(pollingRef.current);
          setBooking((prev) => (prev ? { ...prev, status: statusRes.bookingStatus } : prev));
          setFailureTitle("Thanh toán thất bại");
          setFailureMessage("Đơn đặt vé đã hết hạn hoặc thanh toán không thành công.");
          setIsFailureModalOpen(true);
        }
      } catch {
      }
    }, 3000);

    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, [booking, isPaidSuccess, remainingSeconds, triggerSeatConflictRedirect]);

  useEffect(() => {
    if (isPaidSuccess || isSeatConflict || remainingSeconds <= 0) return;

    const timer = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setFailureTitle("Hết thời gian giữ vé");
          setFailureMessage("Thời gian giữ ghế thanh toán đã hết hạn.");
          setIsFailureModalOpen(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isPaidSuccess, isSeatConflict, remainingSeconds]);

  const isExpired = useMemo(() => {
    if (!booking) return false;
    return booking.status === "EXPIRED" || remainingSeconds <= 0;
  }, [booking, remainingSeconds]);

  const isCancelled = useMemo(() => {
    return booking?.status === "CANCELLED";
  }, [booking]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const seatNames = useMemo(() => {
    if (!booking?.seats?.length) return "";
    return booking.seats
      .map((s) => `${s.seatRow}${String(s.seatColumn).padStart(2, "0")}`)
      .join(", ");
  }, [booking]);

  const totalSeatsPrice = useMemo(() => {
    if (!booking?.seats?.length) return booking?.totalAmount || 0;
    return booking.seats.reduce((sum, s) => sum + (s.price || 0), 0);
  }, [booking]);

  const handleCopyCode = () => {
    if (!booking?.bookingCode) return;
    navigator.clipboard.writeText(booking.bookingCode);
    toast.success("Đã sao chép mã đơn đặt vé: " + booking.bookingCode);
  };

  // Hủy đơn đang chờ nếu user bấm quay lại trang chọn ghế
  const handleBack = async () => {
    manualBackRef.current = true;
    if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current);
    if (booking?.status === "PENDING") {
      try {
        await bookingApiService.cancelBooking(booking.id);
        toast.info("Đã hủy giữ chỗ và giải phóng ghế.");
      } catch {
      }
    }
    if (booking?.showtimeId) {
      router.push(`/booking/${booking.showtimeId}`);
    } else {
      router.back();
    }
  };

  // Gọi API kiểm tra ghế và lấy link thanh toán VNPay rồi chuyển hướng trình duyệt sang cổng VNPay
  const handleOpenVnpayGateway = async () => {
    if (!booking) return;

    if (isProcessing) return;

    if (isExpired || isCancelled) {
      toast.error("Đơn đặt vé không còn hợp lệ. Vui lòng chọn lại ghế!");
      return;
    }

    try {
      setIsProcessing(true);
      toast.loading("Đang mở cổng thanh toán VNPay Sandbox...", { id: "vnpay-loading" });

      const res = await bookingApiService.payWithVnpay(booking.id);

      if (res.paymentUrl) {
        toast.success("Đang chuyển hướng sang cổng thanh toán VNPay...", { id: "vnpay-loading" });
        window.location.href = res.paymentUrl;
      } else {
        toast.error("Không nhận được URL thanh toán từ cổng VNPay", { id: "vnpay-loading" });
        setIsProcessing(false);
      }
    } catch (err: unknown) {
      setIsProcessing(false);
      toast.dismiss("vnpay-loading");
      const msg = getErrorMessage(err, "Không thể kết nối cổng VNPay lúc này. Vui lòng thử lại!");
      const lowerMsg = msg.toLowerCase();
      if (
        lowerMsg.includes("thanh toán trước") ||
        lowerMsg.includes("chờ thanh toán") ||
        lowerMsg.includes("không có ghế hợp lệ")
      ) {
        triggerSeatConflictRedirect(seatNames, msg);
      } else {
        toast.error(msg);
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] bg-[#1e1c18] flex items-center justify-center p-4">
        <Loading text="Đang chuẩn bị thông tin thanh toán VNPay..." size="lg" />
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="min-h-[70vh] bg-[#1e1c18] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#2d2a25] p-6 rounded-2xl shadow-xl border border-[#3d3933] text-white">
          <ErrorState
            title="Không thể tải trang thanh toán"
            error={error || "Đơn đặt vé không tồn tại hoặc đã hết hạn."}
          />
          <div className="mt-4 text-center">
            <Link
              href="/showtimes"
              className="text-xs font-bold text-[#ff7218] hover:underline"
            >
              Quay lại danh sách lịch chiếu
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#1e1c18] text-[#fefdfc] pb-24">
      <div className="bg-[#1a1814] border-b border-[#3d3933] shadow-md sticky top-0 z-30 backdrop-blur-md bg-opacity-95">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-center sm:justify-start gap-8 sm:gap-14 py-3.5 text-xs sm:text-sm font-medium overflow-x-auto">
            <Link
              href="/showtimes"
              className="text-[#b8b3ab] hover:text-white transition whitespace-nowrap"
            >
              Chọn phim/ suất
            </Link>

            <button
              type="button"
              onClick={handleBack}
              className="text-[#b8b3ab] hover:text-white transition whitespace-nowrap cursor-pointer"
            >
              Chọn ghế
            </button>

            <div className="relative text-white font-bold whitespace-nowrap">
              <span className="text-[#ff7218]">Thanh toán VNPay</span>
              <span className="absolute -bottom-3.5 left-0 right-0 h-0.5 bg-[#ff7218] rounded-full shadow-[0_0_8px_#ff7218]" />
            </div>

            <span
              className={`whitespace-nowrap ${
                isPaidSuccess ? "text-[#ff7218] font-bold" : "text-[#b8b3ab]/50"
              }`}
            >
              Xác nhận vé
            </span>
          </div>
        </div>
      </div>

      {(isExpired || isCancelled) && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-4">
          <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-4 text-xs sm:text-sm text-rose-300 flex items-start sm:items-center justify-between gap-3 shadow-lg">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="h-5 w-5 text-rose-400 shrink-0" />
              <span>
                {isCancelled
                  ? "Đơn đặt vé này đã bị hủy. Ghế đã được giải phóng."
                  : "Đã hết thời hạn giữ ghế thanh toán! Ghế đã được hoàn trả lại hệ thống."}
              </span>
            </div>
            <button
              type="button"
              onClick={handleBack}
              className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shrink-0 transition flex items-center gap-1 cursor-pointer"
            >
              <RefreshCcw className="h-3.5 w-3.5" />
              <span>Chọn lại ghế</span>
            </button>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {isPaidSuccess ? (
          <div className="max-w-xl mx-auto bg-[#24221e] rounded-2xl border border-[#3d3933] p-6 sm:p-8 shadow-2xl text-center space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#ff7218]/15 border border-[#ff7218]/30 text-[#ff7218] shrink-0">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <div className="text-left">
                <h2 className="text-xl sm:text-2xl font-black text-white uppercase tracking-wide">
                  ĐẶT VÉ THÀNH CÔNG
                </h2>
                <p className="text-xs text-[#b8b3ab]">
                  Mã đơn: <span className="font-mono font-bold text-[#ff7218]">{booking.bookingCode}</span>
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[#3d3933] bg-[#1a1916] p-4 text-left space-y-3 text-xs">
              <div className="border-b border-[#3d3933]/60 pb-2">
                <span className="text-[10px] uppercase font-bold text-[#b8b3ab] block">Phim</span>
                <span className="text-sm font-black text-white uppercase">{booking.movieTitle}</span>
              </div>

              <div className="flex justify-between py-1 border-b border-[#3d3933]/60">
                <span className="text-[#b8b3ab]">Suất chiếu:</span>
                <span className="font-bold text-[#ff7218]">
                  {formatHHmm(booking.startTime)} - {formatDateOnly(booking.startTime)}
                </span>
              </div>

              <div className="flex justify-between py-1 border-b border-[#3d3933]/60">
                <span className="text-[#b8b3ab]">Rạp / Phòng chiếu:</span>
                <span className="font-semibold text-white">
                  {booking.cinemaName} • {booking.roomName}
                </span>
              </div>

              <div className="flex justify-between py-1 border-b border-[#3d3933]/60">
                <span className="text-[#b8b3ab]">Vị trí ghế:</span>
                <span className="font-bold text-white">{seatNames}</span>
              </div>

              <div className="flex justify-between py-1 pt-1">
                <span className="text-[#b8b3ab] text-xs font-semibold">Tổng thanh toán:</span>
                <span className="font-black text-base text-[#ff7218]">
                  {formatMetizVND(booking.totalAmount)}
                </span>
              </div>
            </div>

            <div className="rounded-lg bg-[#2d2a25] border border-[#3d3933]/60 p-3 text-[11px] text-[#b8b3ab] text-left leading-relaxed">
              Vui lòng xuất trình mã đơn <strong className="text-white font-mono">{booking.bookingCode}</strong> tại quầy vé hoặc máy in vé Kiosk trước giờ chiếu 15 phút.
            </div>

            <div className="flex items-center gap-3 pt-1">
              <Link
                href="/portfolio"
                className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-[#ff7218] hover:bg-[#e06413] py-2.5 text-xs sm:text-sm font-bold text-white transition shadow-md shadow-[#ff7218]/20"
              >
                <Ticket className="h-4 w-4" />
                <span>Xem vé của tôi</span>
              </Link>

              <button
                type="button"
                onClick={() => setIsSuccessModalOpen(true)}
                className="rounded-xl border border-[#3d3933] bg-[#2d2a25] hover:border-[#ff7218]/50 hover:text-white py-2.5 px-4 text-xs sm:text-sm font-semibold text-[#b8b3ab] transition cursor-pointer"
              >
                <span>Xem chi tiết vé</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col lg:flex-row items-start gap-6">
            <div className="flex-1 w-full space-y-6">
              <div className="bg-[#24221e] rounded-2xl border border-[#3d3933] p-6 sm:p-7 shadow-xl space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#3d3933] pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#ff7218]/15 border border-[#ff7218]/30 text-[#ff7218]">
                      <CreditCard className="h-5 w-5" />
                    </div>
                    <h2 className="text-base sm:text-lg font-black text-white tracking-wide uppercase">
                      PHƯƠNG THỨC THANH TOÁN
                    </h2>
                  </div>

                  <div
                    className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold border transition ${
                      remainingSeconds <= 60
                        ? "bg-rose-950/60 border-rose-700 text-rose-400 animate-pulse"
                        : "bg-amber-950/40 border-amber-800/60 text-amber-400"
                    }`}
                  >
                    <Clock className="h-4 w-4" />
                    <span>Thời gian giữ ghế: {formatTimer(remainingSeconds)}</span>
                  </div>
                </div>

                <div className="py-1">
                  <label className="flex items-center gap-3.5 p-4 rounded-xl border-2 border-[#ff7218] bg-[#ff7218]/5 cursor-pointer transition hover:bg-[#ff7218]/10 shadow-sm">
                    <div className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#ff7218] shrink-0">
                      <div className="h-2.5 w-2.5 rounded-full bg-[#ff7218]" />
                    </div>

                    <div className="flex items-center gap-0.5 px-2.5 py-1 rounded bg-white border border-gray-200 shrink-0 shadow-sm">
                      <span className="text-[#005baa] font-black text-xs sm:text-sm tracking-tight">VN</span>
                      <span className="text-[#ed1c24] font-black text-xs sm:text-sm tracking-tight">PAY</span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <span className="text-sm sm:text-base font-bold text-white block">
                        Cổng thanh toán VNPay
                      </span>
                      <span className="text-xs text-[#8c867c]">
                        Hỗ trợ VNPAY-QR, thẻ ATM nội địa & thẻ thanh toán quốc tế (Visa, Master, JCB)
                      </span>
                    </div>
                  </label>
                </div>

                <div className="pt-2 text-xs text-[#8c867c] leading-relaxed">
                  <p>
                    * Bằng việc click/chạm vào <strong className="text-white font-bold">THANH TOÁN</strong> bên phải, bạn đã xác nhận hiểu rõ các{" "}
                    <span className="text-[#ff7218] hover:underline cursor-pointer">Quy Định Giao Dịch Trực Tuyến</span> của Cinemê.
                  </p>
                </div>
              </div>
            </div>

            <div className="w-full lg:w-96 bg-[#24221e] rounded-2xl border border-[#3d3933] p-5 sm:p-6 shadow-xl shrink-0 self-start sticky top-20 space-y-4">
              <div className="flex items-start gap-4">
                <div className="relative aspect-[2/3] w-24 shrink-0 overflow-hidden rounded-xl border border-[#3d3933] bg-black shadow-md">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={booking.posterUrl || "/image/poster/ChiChiEmEm3.jpg"}
                    alt={booking.movieTitle}
                    className="h-full w-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = "/image/poster/ChiChiEmEm3.jpg";
                    }}
                  />
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <h3 className="font-black text-white text-sm sm:text-base leading-snug uppercase line-clamp-2">
                    {booking.movieTitle}
                  </h3>
                  <p className="text-xs font-semibold text-[#ff7218]">Định dạng 2D</p>
                </div>
              </div>

              <div className="space-y-1.5 text-xs text-[#b8b3ab]">
                <div className="flex">
                  <span className="w-24 shrink-0 text-[#b8b3ab]">Chi nhánh:</span>
                  <span className="font-medium text-white truncate">
                    {booking.cinemaName || "Cinemê Cinema"}
                  </span>
                </div>
                <div className="flex">
                  <span className="w-24 shrink-0 text-[#b8b3ab]">Suất chiếu:</span>
                  <span className="font-medium text-white">
                    {formatHHmm(booking.startTime)} - {formatDateOnly(booking.startTime)}
                  </span>
                </div>
                <div className="flex">
                  <span className="w-24 shrink-0 text-[#b8b3ab]">Phòng chiếu:</span>
                  <span className="font-medium text-white">
                    {booking.roomName || "01"}
                  </span>
                </div>
                <div className="flex">
                  <span className="w-24 shrink-0 text-[#b8b3ab]">Ghế đã chọn:</span>
                  <span className="font-bold text-[#ff7218] break-words flex-1">
                    {seatNames || "--"}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs py-1 border-t border-[#3d3933]/60 pt-2.5">
                <span className="text-[#b8b3ab]">Mã đơn:</span>
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-[#ff7218] font-mono">{booking.bookingCode}</span>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="text-gray-400 hover:text-white cursor-pointer"
                    title="Sao chép mã"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="border-t border-[#3d3933]/60 pt-3 space-y-2 text-xs">
                {booking.seats?.map((seat, idx) => {
                  const seatCode = `${seat.seatRow}${String(seat.seatColumn).padStart(2, "0")}`;
                  const rawName = (seat.seatTypeName || "").toUpperCase();
                  const typeName =
                    rawName.includes("DOI") || rawName.includes("COUPLE") || rawName.includes("SWEETBOX")
                      ? "GHẾ COUPLE"
                      : rawName.includes("VIP")
                      ? "GHẾ VIP"
                      : rawName.includes("THUONG")
                      ? "GHẾ THƯỜNG"
                      : rawName || "GHẾ";
                  return (
                    <div key={idx} className="flex items-center justify-between">
                      <span className="text-[#b8b3ab]">
                        1x {typeName} - {seatCode}
                      </span>
                      <span className="font-semibold text-white">
                        {formatMetizVND(seat.price)}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-[#3d3933]/60 pt-3 space-y-2 text-xs">
                <div className="flex items-center justify-between text-[#b8b3ab]">
                  <span>Tổng tiền ghế ({booking.seats?.length || 0})</span>
                  <span className="font-semibold text-white">
                    {formatMetizVND(totalSeatsPrice)}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#3d3933] text-sm">
                  <span className="font-bold text-white">Tổng thanh toán</span>
                  <span className="font-black text-base sm:text-lg text-[#ff7218]">
                    {formatMetizVND(booking.totalAmount)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleBack}
                  className="w-full py-2.5 px-3 rounded-xl border border-[#ff7218] text-[#ff7218] hover:bg-[#ff7218]/10 text-xs sm:text-sm font-bold transition flex items-center justify-center cursor-pointer"
                >
                  Quay lại
                </button>

                <button
                  type="button"
                  onClick={handleOpenVnpayGateway}
                  disabled={isProcessing || isExpired || isCancelled}
                  className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#ea580c] to-[#ff7218] hover:from-[#d94e08] hover:to-[#f06107] text-white text-xs sm:text-sm font-bold transition shadow-lg shadow-[#ff7218]/25 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Đang mở...</span>
                    </>
                  ) : isExpired ? (
                    <span>Hết hạn giữ vé</span>
                  ) : isCancelled ? (
                    <span>Đơn đã hủy</span>
                  ) : (
                    <span>Thanh toán VNPay</span>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {booking && (
        <BookingSuccessModal
          isOpen={isSuccessModalOpen}
          onClose={() => setIsSuccessModalOpen(false)}
          bookingCode={booking.bookingCode}
          totalAmount={booking.totalAmount}
        />
      )}

      <BookingFailureModal
        isOpen={isFailureModalOpen}
        onClose={() => {
          setIsFailureModalOpen(false);
          if (isSeatConflict && booking?.showtimeId) {
            if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current);
            router.replace(`/booking/${booking.showtimeId}`);
          }
        }}
        title={failureTitle}
        message={failureMessage}
        bookingCode={booking?.bookingCode}
        retryHref={booking?.showtimeId ? `/booking/${booking.showtimeId}` : "/showtimes"}
        retryLabel="Chọn ghế khác ngay"
        showHotline={!isSeatConflict}
      />
    </div>
  );
}
