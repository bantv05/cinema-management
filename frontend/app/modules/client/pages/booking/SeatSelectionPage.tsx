"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Lock, Loader2 } from "lucide-react";
import {
  showtimeApiService,
  type Showtime,
  type ShowtimeSeat,
  type ShowtimeSeatMap,
} from "@/services/showtimeApi";
import {
  bookingApiService,
  type HoldSeatResponse,
} from "@/services/bookingApi";
import { getAccessToken, getStoredUser } from "@/lib/auth/tokenStorage";
import { getErrorMessage } from "@/lib/apiClient";
import { useSeatWebSocket, type SeatStatusEvent } from "@/hooks/useSeatWebSocket";
import Loading from "../../components/Loading";
import ErrorState from "../../components/ErrorState";
import AuthModal from "../../components/AuthModal";

interface SeatSelectionPageProps {
  showtimeId: string;
}

const MAX_SEATS_PER_BOOKING = 8;

const DEFAULT_COUNTDOWN_SECONDS = 300;

function formatVND(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || amount === 0) return "0 đ";
  return new Intl.NumberFormat("vi-VN").format(amount) + " đ";
}

function formatAmountOnly(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || amount === 0) return "0";
  return new Intl.NumberFormat("vi-VN").format(amount);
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

export function isCoupleSeat(seat: ShowtimeSeat | null | undefined): boolean {
  if (!seat) return false;
  if (seat.seatSpan === 2) return true;
  const rawName = (seat.seatTypeName || "")
    .replace(/[đĐ]/g, "d")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  if (
    /\b(doi|couple|sweetbox)\b/.test(rawName) ||
    rawName.includes("doi") ||
    rawName.includes("couple") ||
    rawName.includes("sweetbox")
  ) {
    return true;
  }
  const color = (seat.colorCode || "").toLowerCase();
  return (
    color === "#e91e63" ||
    color === "#ec4899" ||
    color === "#f43f5e" ||
    color === "#db2777" ||
    color === "#be185d"
  );
}

export function isVipSeat(seat: ShowtimeSeat | null | undefined): boolean {
  if (!seat || isCoupleSeat(seat)) return false;
  const rawName = (seat.seatTypeName || "").toUpperCase();
  if (rawName.includes("VIP")) return true;
  const color = (seat.colorCode || "").toLowerCase();
  return (
    color === "#ffc107" ||
    color === "#f59e0b" ||
    color === "#eab308" ||
    color === "#d97706"
  );
}

export function getFriendlySeatTypeName(seat: ShowtimeSeat | null | undefined): string {
  if (!seat) return "Ghế";
  if (isCoupleSeat(seat)) return "Ghế Couple";
  if (isVipSeat(seat)) return "Ghế VIP";
  return "Ghế Thường";
}

export default function SeatSelectionPage({ showtimeId }: SeatSelectionPageProps) {
  const router = useRouter();
  const idNumber = Number(showtimeId);
  const isInvalidId = isNaN(idNumber) || idNumber <= 0;

  const [showtime, setShowtime] = useState<Showtime | null>(null);
  const [seatMap, setSeatMap] = useState<ShowtimeSeatMap | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(
    isInvalidId ? "Mã suất chiếu không hợp lệ." : null,
  );

  const [selectedSeatIds, setSelectedSeatIds] = useState<number[]>([]);

  const [holdResult, setHoldResult] = useState<HoldSeatResponse | null>(null);
  const [holdingLoading, setHoldingLoading] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isAgeModalOpen, setIsAgeModalOpen] = useState(false);

  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const handleZoomIn = () => setZoomLevel((z) => Math.min(1.3, +(z + 0.1).toFixed(1)));
  const handleZoomOut = () => setZoomLevel((z) => Math.max(0.7, +(z - 0.1).toFixed(1)));

  const [remainingSeconds, setRemainingSeconds] = useState<number>(DEFAULT_COUNTDOWN_SECONDS);

  useEffect(() => {
    const interval = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setSelectedSeatIds([]);
          setHoldResult(null);
          toast.error("Thời gian chọn và giữ ghế (5 phút) đã hết hạn! Vui lòng chọn lại.");
          setReloadKey((k) => k + 1);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Đồng bộ trạng thái ghế ngay khi nhận sự kiện WebSocket từ server
  const handleWebSocketSeatEvent = useCallback(
    (event: SeatStatusEvent) => {
      if (!event || event.showtimeId !== idNumber) return;

      const currentUserId = getStoredUser<{ id: number }>()?.id;
      const isMyAction = Boolean(
        currentUserId && event.userId && currentUserId === event.userId
      );

      const affectedIds = new Set(event.seats.map((s) => s.showtimeSeatId));

      if (event.eventType === "SEAT_HELD") {
        if (!isMyAction) {
          setSeatMap((prev) => {
            if (!prev) return prev;
            return {
              ...prev,
              seats: prev.seats.map((s) =>
                affectedIds.has(s.id) ? { ...s, status: "LOCKED" } : s
              ),
            };
          });

          setSelectedSeatIds((prevSelected) => {
            const hasConflict = prevSelected.some((id) => affectedIds.has(id));
            if (hasConflict) {
              toast.warning("Có ghế bạn đang chọn vừa được người khác giữ chỗ!");
              return prevSelected.filter((id) => !affectedIds.has(id));
            }
            return prevSelected;
          });
        }
      } else if (
        event.eventType === "SEAT_RELEASED" ||
        event.eventType === "SEAT_EXPIRED"
      ) {
        setSeatMap((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            seats: prev.seats.map((s) =>
              affectedIds.has(s.id) ? { ...s, status: "AVAILABLE" } : s
            ),
          };
        });
      } else if (event.eventType === "SEAT_BOOKED") {
        setSeatMap((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            seats: prev.seats.map((s) =>
              affectedIds.has(s.id) ? { ...s, status: "BOOKED" } : s
            ),
          };
        });

        if (!isMyAction) {
          const takenMap = new Map(
            event.seats.map((s) => [
              s.showtimeSeatId,
              s.seatRow && s.seatColumn != null
                ? `${s.seatRow}${String(s.seatColumn).padStart(2, "0")}`
                : "",
            ])
          );
          setSelectedSeatIds((prevSelected) => {
            const conflictedIds = prevSelected.filter((id) => affectedIds.has(id));
            if (conflictedIds.length > 0) {
              const labels = conflictedIds
                .map((id) => takenMap.get(id))
                .filter(Boolean)
                .join(", ");
              toast.warning(
                labels
                  ? `Ghế ${labels} bạn đang chọn vừa được khách hàng khác thanh toán! Vui lòng chọn ghế khác.`
                  : "Có ghế bạn đang chọn vừa được khách hàng khác thanh toán! Vui lòng chọn ghế khác."
              );
              return prevSelected.filter((id) => !affectedIds.has(id));
            }
            return prevSelected;
          });
        }
      }
    },
    [idNumber]
  );

  useSeatWebSocket({
    showtimeId: isInvalidId ? null : idNumber,
    onSeatEvent: handleWebSocketSeatEvent,
  });

  useEffect(() => {
    if (isInvalidId) return;
    let ignore = false;

    Promise.allSettled([
      showtimeApiService.getById(idNumber),
      showtimeApiService.getSeatMap(idNumber),
    ])
      .then(([showtimeRes, seatMapRes]) => {
        if (ignore) return;
        if (showtimeRes.status === "fulfilled") {
          setShowtime(showtimeRes.value);
        } else {
          setError(
            getErrorMessage(
              showtimeRes.reason,
              "Không tìm thấy thông tin suất chiếu.",
            ),
          );
        }

        if (seatMapRes.status === "fulfilled") {
          setSeatMap(seatMapRes.value);
          setSelectedSeatIds((prev) => {
            const currentSeats = seatMapRes.value.seats;
            return prev.filter((id) => {
              const s = currentSeats.find((x) => x.id === id);
              return s && s.status === "AVAILABLE";
            });
          });
        } else {
          setError(
            getErrorMessage(
              seatMapRes.reason,
              "Không thể tải sơ đồ ghế của phòng chiếu.",
            ),
          );
        }

        setLoading(false);
      })
      .catch((err) => {
        if (ignore) return;
        setError(getErrorMessage(err, "Đã xảy ra lỗi khi tải dữ liệu ghế."));
        setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [idNumber, isInvalidId, reloadKey]);

  useEffect(() => {
    if (isInvalidId || holdResult) return;

    const pollingInterval = setInterval(() => {
      showtimeApiService
        .getSeatMap(idNumber)
        .then((data) => {
          setSeatMap(data);
        })
        .catch(() => {});
    }, 10000);

    return () => clearInterval(pollingInterval);
  }, [idNumber, isInvalidId, holdResult]);

  const seatLookup = useMemo(() => {
    const map = new Map<string, ShowtimeSeat>();
    if (seatMap?.seats) {
      seatMap.seats.forEach((seat) => {
        map.set(`${seat.seatRow}-${seat.seatColumn}`, seat);
      });
    }
    return map;
  }, [seatMap]);

  const sortedRows = useMemo(() => {
    if (!seatMap?.seats) return [];
    const set = new Set<string>();
    seatMap.seats.forEach((s) => set.add(s.seatRow));
    return Array.from(set).sort();
  }, [seatMap]);

  const selectedSeatsInfo = useMemo(() => {
    if (!seatMap?.seats) return [];
    return seatMap.seats.filter((s) => selectedSeatIds.includes(s.id));
  }, [seatMap, selectedSeatIds]);

  const selectedSeatNames = useMemo(() => {
    return selectedSeatsInfo
      .map((s) => `${s.seatRow}${String(s.seatColumn).padStart(2, "0")}`)
      .join(", ");
  }, [selectedSeatsInfo]);

  const totalAmount = useMemo(() => {
    if (holdResult?.totalAmount) return Number(holdResult.totalAmount);
    return selectedSeatsInfo.reduce((sum, s) => sum + Number(s.price || 0), 0);
  }, [holdResult, selectedSeatsInfo]);

  // Xử lý chọn hoặc bỏ chọn 1 ghế (tối đa 8 ghế/đơn)
  const handleSeatClick = (seat: ShowtimeSeat) => {
    if (seat.status === "BOOKED") {
      toast.error(`Ghế ${seat.seatRow}${String(seat.seatColumn).padStart(2, "0")} đã được bán.`);
      return;
    }
    if (seat.status === "LOCKED") {
      toast.warning(`Ghế ${seat.seatRow}${String(seat.seatColumn).padStart(2, "0")} đang được khách khác giữ.`);
      return;
    }

    if (holdResult) {
      toast.info("Bạn đang trong phiên giữ ghế. Hãy hủy phiên nếu muốn chọn lại.");
      return;
    }

    const isAlreadySelected = selectedSeatIds.includes(seat.id);

    if (isAlreadySelected) {
      setSelectedSeatIds((prev) => prev.filter((id) => id !== seat.id));
    } else {
      if (selectedSeatIds.length >= MAX_SEATS_PER_BOOKING) {
        toast.warning(`Có thể chọn tối đa ${MAX_SEATS_PER_BOOKING} ghế.`);
        return;
      }
      setSelectedSeatIds((prev) => [...prev, seat.id]);
    }
  };

  const handleOpenContinue = () => {
    if (selectedSeatIds.length === 0) {
      toast.warning("Vui lòng chọn ít nhất 1 vị trí ghế ngồi.");
      return;
    }
    setIsAgeModalOpen(true);
  };

  // Tạo đơn đặt vé PENDING từ danh sách ghế đã chọn rồi chuyển sang trang thanh toán
  const handleConfirmAgeAndProceed = async () => {
    setIsAgeModalOpen(false);

    const token = getAccessToken();
    if (!token) {
      toast.warning("Vui lòng đăng nhập tài khoản để tiến hành đặt vé.");
      setIsAuthModalOpen(true);
      return;
    }

    setHoldingLoading(true);
    try {
      const bookingRes = await bookingApiService.createBooking({
        showtimeId: idNumber,
        showtimeSeatIds: selectedSeatIds,
      });

      router.push(`/payment/${bookingRes.id}`);
    } catch (err: unknown) {
      const msg = getErrorMessage(err, "Không thể tạo đơn đặt vé. Vui lòng thử lại.");
      toast.error(msg);
      setReloadKey((k) => k + 1);
    } finally {
      setHoldingLoading(false);
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const ageRating = useMemo(() => {
    if (!showtime?.movieTitle) return "T18";
    if (showtime.movieTitle.includes("T16")) return "T16";
    if (showtime.movieTitle.includes("T13")) return "T13";
    if (showtime.movieTitle.includes("P")) return "P";
    return "T18";
  }, [showtime]);

  const minAgeNumber = ageRating === "T18" ? 18 : ageRating === "T16" ? 16 : ageRating === "T13" ? 13 : 0;

  if (loading) {
    return (
      <div className="min-h-[70vh] bg-[#1e1c18] flex items-center justify-center p-4">
        <Loading text="Đang đồng bộ sơ đồ phòng chiếu..." size="lg" />
      </div>
    );
  }

  if (error || !showtime || !seatMap) {
    return (
      <div className="min-h-[70vh] bg-[#1e1c18] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#2d2a25] p-6 rounded-2xl shadow-xl border border-[#3d3933] text-white">
          <ErrorState
            title="Không thể mở sơ đồ ghế"
            error={error || "Suất chiếu không khả dụng hoặc đã kết thúc."}
            onRetry={() => {
              setLoading(true);
              setReloadKey((k) => k + 1);
            }}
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

  const totalCols = seatMap.totalColumns || 15;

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

            <div className="relative text-white font-bold whitespace-nowrap">
              <span className="text-[#ff7218]">Chọn ghế</span>
              <span className="absolute -bottom-3.5 left-0 right-0 h-0.5 bg-[#ff7218] rounded-full shadow-[0_0_8px_#ff7218]" />
            </div>

            <span className="text-[#b8b3ab]/50 whitespace-nowrap cursor-not-allowed">
              Thanh toán
            </span>

            <span className="text-[#b8b3ab]/50 whitespace-nowrap cursor-not-allowed">
              Xác nhận
            </span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <div className="flex flex-col lg:flex-row items-start gap-6">
          <div className="flex-1 w-full bg-[#24221e] rounded-2xl border border-[#3d3933] p-5 sm:p-6 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#3d3933] pb-4 mb-6">
              <div className="flex flex-wrap items-center gap-4 text-xs font-medium">
                <div className="flex items-center gap-2">
                  <div className="h-6 px-2 rounded border border-cyan-400 text-cyan-300 bg-cyan-950/30 flex items-center justify-center text-[10px] font-bold">
                    A1
                  </div>
                  <span className="text-[#b8b3ab]">Ghế Thường</span>
                </div>

                <div className="flex items-center gap-2">
                  <div className="h-6 px-2 rounded border border-amber-400 text-amber-300 bg-amber-950/30 flex items-center justify-center text-[10px] font-bold">
                    A1
                  </div>
                  <span className="text-[#b8b3ab]">Ghế VIP</span>
                </div>

                <div className="flex items-center gap-2">
                  <div className="h-6 px-2 rounded border border-pink-500 text-pink-300 bg-pink-950/30 flex items-center justify-center text-[10px] font-bold">
                    A1
                  </div>
                  <span className="text-[#b8b3ab]">Ghế Couple</span>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <span className="text-xs text-[#b8b3ab] font-normal">
                  Có thể chọn tối đa {MAX_SEATS_PER_BOOKING} ghế
                </span>
              </div>
            </div>

            <div className="relative mx-auto w-3/4 max-w-xl text-center mb-8">
              <svg viewBox="0 0 500 40" className="w-full h-8 text-[#ff7218]/80 drop-shadow-[0_0_10px_rgba(255,114,24,0.4)]">
                <path
                  d="M 20 35 Q 250 8 480 35"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              </svg>
              <span className="text-xs font-bold tracking-[0.25em] text-[#ff7218] uppercase block -mt-1 drop-shadow-[0_0_6px_rgba(255,114,24,0.5)]">
                SCREEN
              </span>
            </div>

            <div className="overflow-x-auto pb-4 scrollbar-thin">
              <div
                className="min-w-max mx-auto flex flex-col items-center gap-2.5 transition-transform duration-200"
                style={{
                  transform: `scale(${zoomLevel})`,
                  transformOrigin: "top center",
                }}
              >
                {sortedRows.map((rowName) => {
                  const skippedCols = new Set<number>();

                  return (
                    <div key={rowName} className="flex items-center gap-3">
                      <span className="w-4 text-center text-xs font-black text-[#b8b3ab] select-none">
                        {rowName}
                      </span>

                      <div className="flex items-center gap-1.5">
                        {Array.from({ length: totalCols }).map((_, colIdx) => {
                          const colNumber = colIdx + 1;
                          if (skippedCols.has(colNumber)) return null;

                          const seat = seatLookup.get(`${rowName}-${colNumber}`);

                          if (!seat) {
                            return (
                              <div
                                key={`aisle-${rowName}-${colNumber}`}
                                className="w-8 sm:w-8.5 h-7 sm:h-7.5 flex items-center justify-center opacity-0 pointer-events-none"
                              />
                            );
                          }

                          const isCouple = isCoupleSeat(seat);
                          const isDouble = seat.seatSpan === 2;
                          const isVIP = isVipSeat(seat);

                          if (isDouble) {
                            skippedCols.add(colNumber + 1);
                          }

                          const isSelected = selectedSeatIds.includes(seat.id);
                          const isBooked = seat.status === "BOOKED";
                          const isLocked = seat.status === "LOCKED";

                          let seatClass = "";

                          if (isSelected) {
                            seatClass =
                              "bg-[#ff7218] border-[#ff7218] text-white font-black shadow-[0_0_12px_rgba(255,114,24,0.6)] scale-105 z-10";
                          } else if (isBooked) {
                            seatClass =
                              "bg-[#35322d] border-[#3d3933] text-[#78716c] cursor-not-allowed font-medium opacity-60";
                          } else if (isLocked) {
                            seatClass =
                              "bg-amber-950/40 border-amber-700/60 text-amber-400 cursor-not-allowed";
                          } else if (isCouple) {
                            seatClass =
                              "bg-pink-950/20 border-pink-500/80 text-pink-300 hover:bg-pink-950/50 hover:text-white cursor-pointer";
                          } else if (isVIP) {
                            seatClass =
                              "bg-amber-950/20 border-amber-400/80 text-amber-300 hover:bg-amber-950/50 hover:text-white cursor-pointer";
                          } else {
                            seatClass =
                              "bg-cyan-950/20 border-cyan-400/70 text-cyan-200 hover:bg-cyan-950/50 hover:text-white cursor-pointer";
                          }

                          const widthClass = isDouble
                            ? "w-[76px] sm:w-[84px]"
                            : "w-8 sm:w-8.5";

                          const seatCode = `${seat.seatRow}${String(seat.seatColumn).padStart(2, "0")}`;
                          const friendlyType = getFriendlySeatTypeName(seat);

                          return (
                            <button
                              key={seat.id}
                              type="button"
                              onClick={() => handleSeatClick(seat)}
                              disabled={isBooked || isLocked}
                              title={`${friendlyType} ${seatCode} - ${formatVND(seat.price)}`}
                              className={`h-7 sm:h-7.5 rounded-sm border text-[11px] transition-all flex items-center justify-center select-none ${widthClass} ${seatClass}`}
                            >
                              {isLocked ? (
                                <Lock className="h-3 w-3" />
                              ) : (
                                <span>{seatCode}</span>
                              )}
                            </button>
                          );
                        })}
                      </div>

                      <span className="w-4 text-center text-xs font-black text-[#b8b3ab] select-none">
                        {rowName}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-[#3d3933] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleZoomOut}
                    className="h-7 w-7 rounded-full border border-[#3d3933] bg-[#35322d] text-white flex items-center justify-center text-sm font-bold hover:border-[#ff7218] hover:text-[#ff7218] cursor-pointer shadow-xs transition"
                    title="Thu nhỏ sơ đồ"
                  >
                    -
                  </button>
                  <button
                    type="button"
                    onClick={handleZoomIn}
                    className="h-7 w-7 rounded-full border border-[#3d3933] bg-[#35322d] text-white flex items-center justify-center text-sm font-bold hover:border-[#ff7218] hover:text-[#ff7218] cursor-pointer shadow-xs transition"
                    title="Phóng to sơ đồ"
                  >
                    +
                  </button>
                </div>

                <div className="flex items-center gap-5 text-xs text-[#b8b3ab]">
                  <div className="flex items-center gap-2">
                    <div className="h-4 w-4 rounded-xs bg-[#ff7218] shadow-[0_0_6px_#ff7218]" />
                    <span className="text-white font-medium">Ghế đang chọn</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-4 w-4 rounded-xs bg-[#35322d] border border-[#3d3933]" />
                    <span>Ghế đã bán</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-8 sm:text-right">
                <div>
                  <span className="block text-xs text-[#b8b3ab] mb-0.5">Tổng tiền</span>
                  <span className="text-lg font-black text-[#ff7218]">
                    {formatAmountOnly(totalAmount)}
                  </span>
                </div>

                <div>
                  <span className="block text-xs text-[#b8b3ab] mb-0.5">
                    Thời gian giữ ghế
                  </span>
                  <span className="text-lg font-black text-[#ff7218] font-mono tracking-wider">
                    {formatTimer(remainingSeconds)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="w-full lg:w-80 xl:w-96 bg-[#2d2a25] rounded-2xl border border-[#3d3933] p-5 shadow-xl shrink-0 self-start sticky top-20">
            <div className="flex items-start gap-3.5">
              <div className="relative aspect-[2/3] w-20 shrink-0 overflow-hidden rounded-xl border border-[#3d3933] bg-black shadow-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={showtime.moviePosterUrl || "/image/poster/ChiChiEmEm3.jpg"}
                  alt={showtime.movieTitle}
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "/image/poster/ChiChiEmEm3.jpg";
                  }}
                />
              </div>

              <div className="flex-1 min-w-0 space-y-1">
                <h3 className="font-bold text-white text-sm leading-snug line-clamp-2">
                  {showtime.movieTitle}
                </h3>
                <p className="text-xs text-[#ff7218] font-semibold">2D Kỹ thuật số</p>
                <p className="text-xs text-[#b8b3ab]">
                  <span>Suất chiếu: </span>
                  <span className="font-semibold text-white">
                    {formatHHmm(showtime.startTime)} - {formatDateOnly(showtime.startTime)}
                  </span>
                </p>
                <p className="text-xs text-[#b8b3ab]">
                  <span>Rạp: </span>
                  <span className="font-semibold text-white">
                    {showtime.roomName || showtime.cinemaName}
                  </span>
                </p>
                <p className="text-xs text-[#b8b3ab]">
                  <span>Ghế: </span>
                  <span className="font-bold text-[#ff7218] break-words">
                    {selectedSeatNames || "Chưa chọn"}
                  </span>
                </p>

                {selectedSeatsInfo.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1.5">
                    {selectedSeatsInfo.map((s) => {
                      const code = `${s.seatRow}${String(s.seatColumn).padStart(2, "0")}`;
                      const isC = isCoupleSeat(s);
                      const isV = isVipSeat(s);
                      const badgeBorder = isC
                        ? "border-pink-500/80 text-pink-300 bg-pink-950/40"
                        : isV
                        ? "border-amber-400/80 text-amber-300 bg-amber-950/40"
                        : "border-cyan-400/80 text-cyan-200 bg-cyan-950/40";
                      const typeText = isC ? "Couple" : isV ? "VIP" : "Thường";
                      return (
                        <span
                          key={s.id}
                          className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium border ${badgeBorder}`}
                        >
                          {code} ({typeText})
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="border-t border-[#3d3933] my-4" />

            <div className="space-y-2 mb-5">
              <div className="flex items-center justify-between text-xs text-[#b8b3ab]">
                <span>{selectedSeatIds.length} ghế</span>
                <span className="font-semibold text-white">{formatVND(totalAmount)}</span>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="font-bold text-white">Tổng tiền</span>
                <span className="font-black text-[#ff7218] text-xl">
                  {formatVND(totalAmount)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Link
                href="/showtimes"
                className="flex items-center justify-center rounded-xl border border-[#ff7218] text-[#ff7218] bg-transparent hover:bg-[#ff7218]/15 py-3 text-sm font-bold transition text-center cursor-pointer"
              >
                Quay lại
              </Link>

              <button
                type="button"
                onClick={handleOpenContinue}
                disabled={selectedSeatIds.length === 0 || holdingLoading}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#ea580c] to-[#ff7218] hover:from-[#d94e08] hover:to-[#f06107] text-white py-3 text-sm font-bold transition shadow-lg shadow-[#ff7218]/30 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                {holdingLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{holdingLoading ? "Đang xử lý..." : "Tiếp tục"}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {isAgeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 animate-in fade-in duration-200 backdrop-blur-xs">
          <div className="relative w-full max-w-lg rounded-2xl bg-[#2d2a25] border border-[#3d3933] p-6 sm:p-8 text-center shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="mb-4 flex justify-center">
              <span className="inline-flex items-center justify-center rounded-md bg-[#ff7218] px-3.5 py-1 text-xs font-black text-white shadow-md tracking-wider">
                {ageRating}
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-black text-white leading-tight mb-4">
              Xác nhận mua vé cho người có độ tuổi phù hợp
            </h2>

            <p className="text-xs sm:text-sm text-[#b8b3ab] leading-relaxed mb-8 max-w-md mx-auto">
              {minAgeNumber > 0
                ? `Tôi xác nhận mua vé phim này cho người có độ tuổi từ ${minAgeNumber} tuổi trở lên. Vé đã mua không thể hoàn/hủy nếu người xem không đủ tuổi theo quy định.`
                : "Tôi xác nhận mua vé phim này cho người có độ tuổi phù hợp theo quy định của rạp chiếu phim."}
            </p>

            <div className="flex items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => setIsAgeModalOpen(false)}
                className="w-36 rounded-xl bg-[#3d3933] hover:bg-[#4d4841] py-3 text-sm font-bold text-white transition cursor-pointer"
              >
                Từ chối
              </button>

              <button
                type="button"
                disabled={holdingLoading}
                onClick={handleConfirmAgeAndProceed}
                className="w-36 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#ea580c] to-[#ff7218] hover:from-[#d94e08] hover:to-[#f06107] py-3 text-sm font-bold text-white transition shadow-lg shadow-[#ff7218]/30 cursor-pointer disabled:opacity-50"
              >
                {holdingLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Xác nhận</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onSuccess={() => {
          setIsAuthModalOpen(false);
          toast.info("Đã đăng nhập thành công! Hãy nhấn 'Tiếp tục' để tiến hành đặt vé.");
        }}
      />
    </div>
  );
}
