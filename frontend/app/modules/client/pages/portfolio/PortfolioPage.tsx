"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authApiService, type AuthUser } from "@/services/authApi";
import {
  bookingApiService,
  type BookingStatus,
  type MyBooking,
} from "@/services/bookingApi";
import {
  getAccessToken,
  getRefreshToken,
  getStoredUser,
  setStoredUser,
  clearAllAuth,
} from "@/lib/auth/tokenStorage";
import { getSessionFromToken, type Session } from "@/lib/auth/session";
import { getErrorMessage } from "@/lib/apiClient";
import AuthModal from "../../components/AuthModal";
import { notify } from "../../components/Notification";
import TicketDetailModal from "./TicketDetailModal";

const PAGE_SIZE = 6;

type StatusFilter = "ALL" | BookingStatus;

const STATUS_TABS: Array<{ key: StatusFilter; label: string }> = [
  { key: "ALL", label: "Tất cả" },
  { key: "PAID", label: "Đã thanh toán" },
  { key: "PENDING", label: "Chờ thanh toán" },
  { key: "CANCELLED", label: "Đã hủy" },
  { key: "EXPIRED", label: "Hết hạn" },
];

const STATUS_STYLE: Record<BookingStatus, { label: string; className: string }> = {
  PAID: {
    label: "Đã thanh toán",
    className: "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30",
  },
  PENDING: {
    label: "Chờ thanh toán",
    className: "bg-amber-500/15 text-amber-400 border border-amber-500/30",
  },
  CANCELLED: {
    label: "Đã hủy",
    className: "bg-red-500/15 text-red-400 border border-red-500/30",
  },
  EXPIRED: {
    label: "Hết hạn",
    className: "bg-zinc-500/15 text-zinc-400 border border-zinc-500/30",
  },
};

let cachedToken: string | null = null;
let cachedSession: Session | null = null;

// Cache snapshot theo token để useSyncExternalStore không re-render vô hạn
function getClientSessionSnapshot(): Session | null {
  const token = getAccessToken();
  if (token === cachedToken) return cachedSession;
  cachedToken = token;
  cachedSession = getSessionFromToken(token);
  return cachedSession;
}

function subscribeSession(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("userDataUpdated", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("userDataUpdated", callback);
    window.removeEventListener("storage", callback);
  };
}

function formatMoney(amount: number) {
  return `${Math.round(amount || 0).toLocaleString("vi-VN")} đ`;
}

function formatDateTime(iso?: string | null) {
  if (!iso) return "--";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  return `${hh}:${mm} - ${dd}/${mo}/${d.getFullYear()}`;
}

export default function PortfolioPage() {
  const router = useRouter();
  const session = useSyncExternalStore(
    subscribeSession,
    getClientSessionSnapshot,
    () => null,
  );

  const [user, setUser] = useState<AuthUser | null>(null);
  const [bookings, setBookings] = useState<MyBooking[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedBooking, setSelectedBooking] = useState<MyBooking | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [reloadCount, setReloadCount] = useState(0);

  const isCustomer = session?.role === "CUSTOMER";
  const isAdmin = session?.role === "ADMIN";

  useEffect(() => {
    if (!session) return;
    let ignore = false;

    const stored = getStoredUser<AuthUser>();
    if (stored) {
      Promise.resolve().then(() => {
        if (!ignore) setUser(stored);
      });
    }

    authApiService
      .me()
      .then((res) => {
        if (ignore) return;
        setUser(res);
        setStoredUser(res);
      })
      .catch(() => {});

    return () => {
      ignore = true;
    };
  }, [session]);

  useEffect(() => {
    if (!session || !isCustomer) return;
    let ignore = false;

    Promise.resolve().then(() => {
      if (!ignore) {
        setLoading(true);
        setError(null);
      }
    });

    bookingApiService
      .getMyBookings({
        status: statusFilter === "ALL" ? undefined : statusFilter,
        page,
        size: PAGE_SIZE,
      })
      .then((res) => {
        if (ignore) return;
        setBookings(res.content || []);
        setTotalPages(res.totalPages || 0);
      })
      .catch((err) => {
        if (ignore) return;
        setError(getErrorMessage(err, "Không thể tải danh sách đặt vé."));
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [session, isCustomer, statusFilter, page, reloadCount]);

  // Hủy đơn đang chờ thanh toán sau khi người dùng xác nhận
  const handleCancelBooking = async (booking: MyBooking) => {
    const ok = window.confirm(
      `Bạn có chắc muốn hủy đơn ${booking.bookingCode} (${booking.movieTitle}) không?`,
    );
    if (!ok) return;

    setCancellingId(booking.id);
    try {
      await bookingApiService.cancelBooking(booking.id);
      notify.success("Đã hủy đơn", `Đơn ${booking.bookingCode} đã được hủy.`);
      setReloadCount((n) => n + 1);
    } catch (err) {
      notify.error("Lỗi hủy đơn", getErrorMessage(err, "Không thể hủy đơn."));
    } finally {
      setCancellingId(null);
    }
  };

  // Đăng xuất, xóa token và quay về trang chủ
  const handleLogout = async () => {
    const rt = getRefreshToken();
    if (rt) {
      try {
        await authApiService.logout({ refreshToken: rt });
      } catch {
      }
    }
    clearAllAuth();
    setUser(null);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("userDataUpdated"));
    }
    router.push("/");
  };

  if (!session) {
    return (
      <div className="min-h-[70vh] bg-[#141311] px-4 py-16">
        <div className="mx-auto max-w-md rounded-xl border border-[#3d3933] bg-[#24221e] p-6 text-center">
          <h1 className="text-lg font-bold text-white">Hồ sơ & Vé đã đặt</h1>
          <p className="mt-2 text-sm text-[#b8b3ab]">
            Bạn cần đăng nhập để xem thông tin tài khoản và lịch sử đặt vé.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="rounded-lg bg-[#ff7218] px-5 py-2 text-sm font-semibold text-white hover:bg-[#e06413] cursor-pointer"
            >
              Đăng nhập
            </button>
            <Link
              href="/"
              className="rounded-lg border border-[#3d3933] px-5 py-2 text-sm text-[#b8b3ab] hover:text-white"
            >
              Trang chủ
            </Link>
          </div>
        </div>

        <AuthModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          initialMode="login"
        />
      </div>
    );
  }

  const filteredBookings = bookings.filter((b) => {
    const q = keyword.trim().toLowerCase();
    if (!q) return true;
    return (
      b.bookingCode.toLowerCase().includes(q) ||
      b.movieTitle.toLowerCase().includes(q) ||
      b.cinemaName.toLowerCase().includes(q)
    );
  });

  const displayName = user?.fullName || session.email.split("@")[0];
  const displayEmail = user?.email || session.email;

  return (
    <div className="min-h-screen bg-[#141311] px-4 py-8 text-white">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="rounded-xl border border-[#3d3933] bg-[#24221e] p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-xl font-bold text-white">{displayName}</h1>
              <div className="mt-1.5 space-y-0.5 text-sm text-[#b8b3ab]">
                <p>Email: {displayEmail}</p>
                <p>Số điện thoại: {user?.phone || "Chưa cập nhật"}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                href="/showtimes"
                className="rounded-lg bg-[#ff7218] px-4 py-2 text-xs font-semibold text-white hover:bg-[#e06413]"
              >
                Đặt vé mới
              </Link>
              {isAdmin && (
                <Link
                  href="/admin/bookings"
                  className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-black hover:bg-amber-400"
                >
                  Trang quản trị
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg border border-[#3d3933] px-4 py-2 text-xs font-medium text-[#b8b3ab] hover:border-red-500/50 hover:text-red-400 cursor-pointer"
              >
                Đăng xuất
              </button>
            </div>
          </div>
        </div>

        {isAdmin ? (
          <div className="rounded-xl border border-[#3d3933] bg-[#24221e] p-6 text-center">
            <p className="text-sm text-[#b8b3ab]">
              Tài khoản quản trị không dùng mục đặt vé cá nhân. Vui lòng xem đơn
              hàng tại trang Quản trị.
            </p>
            <Link
              href="/admin/bookings"
              className="mt-4 inline-block rounded-lg bg-[#ff7218] px-4 py-2 text-xs font-semibold text-white hover:bg-[#e06413]"
            >
              Đi đến Quản lý đặt vé
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-lg font-bold text-white">Danh sách vé đã đặt</h2>
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Tìm theo mã đơn hoặc tên phim..."
                className="w-full rounded-lg border border-[#3d3933] bg-[#24221e] px-3 py-2 text-xs text-white placeholder-[#8c867c] focus:border-[#ff7218] focus:outline-none sm:w-64"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {STATUS_TABS.map((tab) => {
                const active = statusFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => {
                      setStatusFilter(tab.key);
                      setPage(0);
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                      active
                        ? "bg-[#ff7218] text-white"
                        : "border border-[#3d3933] bg-[#24221e] text-[#b8b3ab] hover:text-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {loading ? (
              <div className="rounded-xl border border-[#3d3933] bg-[#24221e] p-8 text-center text-sm text-[#b8b3ab]">
                Đang tải danh sách vé...
              </div>
            ) : error ? (
              <div className="rounded-xl border border-red-500/30 bg-[#24221e] p-6 text-center">
                <p className="text-sm text-red-400">{error}</p>
                <button
                  type="button"
                  onClick={() => setReloadCount((n) => n + 1)}
                  className="mt-3 rounded-lg bg-[#ff7218] px-4 py-1.5 text-xs font-semibold text-white cursor-pointer"
                >
                  Thử lại
                </button>
              </div>
            ) : filteredBookings.length === 0 ? (
              <div className="rounded-xl border border-[#3d3933] bg-[#24221e] p-8 text-center">
                <p className="text-sm text-[#b8b3ab]">Chưa có đơn đặt vé nào.</p>
                <Link
                  href="/showtimes"
                  className="mt-4 inline-block rounded-lg bg-[#ff7218] px-4 py-2 text-xs font-semibold text-white hover:bg-[#e06413]"
                >
                  Xem lịch chiếu
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredBookings.map((booking) => {
                  const statusInfo = STATUS_STYLE[booking.status];
                  const seatText =
                    booking.seats.length > 0
                      ? booking.seats
                          .map(
                            (s) =>
                              `${s.seatRow}${String(s.seatColumn).padStart(2, "0")}`,
                          )
                          .join(", ")
                      : "Đã trả ghế";

                  return (
                    <div
                      key={booking.id}
                      className="flex flex-col gap-4 rounded-xl border border-[#3d3933] bg-[#24221e] p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex gap-4">
                        <div className="h-24 w-16 shrink-0 overflow-hidden rounded-lg bg-[#1a1916]">
                          {booking.posterUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={booking.posterUrl}
                              alt={booking.movieTitle}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[10px] text-[#8c867c]">
                              Poster
                            </div>
                          )}
                        </div>

                        <div className="space-y-1 text-xs">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded px-2 py-0.5 text-[11px] font-semibold ${statusInfo.className}`}
                            >
                              {statusInfo.label}
                            </span>
                            <span className="font-mono text-[#ff7218]">
                              {booking.bookingCode}
                            </span>
                          </div>

                          <h3 className="text-sm font-bold text-white">
                            {booking.movieTitle}
                          </h3>

                          <p className="text-[#b8b3ab]">
                            Rạp: {booking.cinemaName} ({booking.roomName})
                          </p>
                          <p className="text-[#b8b3ab]">
                            Suất chiếu: {formatDateTime(booking.startTime)}
                          </p>
                          <p className="text-[#b8b3ab]">
                            Ghế:{" "}
                            <span className="font-semibold text-white">
                              {seatText}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-row items-center justify-between gap-3 border-t border-[#3d3933] pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                        <div className="sm:text-right">
                          <p className="text-base font-bold text-[#ff7218]">
                            {formatMoney(booking.totalAmount)}
                          </p>
                          {booking.createdAt && (
                            <p className="text-[11px] text-[#8c867c]">
                              Đặt lúc: {formatDateTime(booking.createdAt)}
                            </p>
                          )}
                        </div>

                        <div className="flex gap-2">
                          {booking.status === "PAID" && (
                            <button
                              type="button"
                              onClick={() => setSelectedBooking(booking)}
                              className="rounded-lg bg-[#ff7218] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#e06413] cursor-pointer"
                            >
                              Xem vé
                            </button>
                          )}

                          {booking.status === "PENDING" && (
                            <>
                              <Link
                                href={`/payment/${booking.id}`}
                                className="rounded-lg bg-[#ff7218] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#e06413]"
                              >
                                Thanh toán
                              </Link>
                              <button
                                type="button"
                                disabled={cancellingId === booking.id}
                                onClick={() => handleCancelBooking(booking)}
                                className="rounded-lg border border-red-500/40 px-3 py-1.5 text-xs font-medium text-red-400 hover:bg-red-500/10 disabled:opacity-50 cursor-pointer"
                              >
                                {cancellingId === booking.id ? "Đang hủy..." : "Hủy đơn"}
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-3 pt-3 text-xs">
                <button
                  type="button"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="rounded-lg border border-[#3d3933] bg-[#24221e] px-3 py-1.5 text-white disabled:opacity-40 cursor-pointer"
                >
                  Trang trước
                </button>
                <span className="text-[#b8b3ab]">
                  {page + 1} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages - 1}
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  className="rounded-lg border border-[#3d3933] bg-[#24221e] px-3 py-1.5 text-white disabled:opacity-40 cursor-pointer"
                >
                  Trang sau
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <TicketDetailModal
        booking={selectedBooking}
        onClose={() => setSelectedBooking(null)}
      />
    </div>
  );
}
