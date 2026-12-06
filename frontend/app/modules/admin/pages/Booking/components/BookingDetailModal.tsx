"use client";

import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import Skeleton from "@mui/material/Skeleton";
import Tooltip from "@mui/material/Tooltip";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Film,
  Mail,
  MapPin,
  Phone,
  Ticket,
  User,
  X,
  XCircle,
} from "lucide-react";
import Image from "next/image";
import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/apiClient";
import {
  bookingApiService,
  type AdminBooking,
  type AdminBookingDetail,
  BOOKING_STATUS_BADGE,
} from "@/services/bookingApi";

interface BookingDetailModalProps {
  bookingSummary: AdminBooking | null;
  open: boolean;
  onClose: () => void;
}

export default function BookingDetailModal({
  bookingSummary,
  open,
  onClose,
}: BookingDetailModalProps) {
  const [detail, setDetail] = useState<AdminBookingDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    if (!open || !bookingSummary) {
      Promise.resolve().then(() => {
        if (!ignore) {
          setDetail(null);
          setError(null);
        }
      });
      return () => {
        ignore = true;
      };
    }

    Promise.resolve().then(() => {
      if (!ignore) {
        setLoading(true);
        setError(null);
      }
    });

    bookingApiService
      .getById(bookingSummary.id)
      .then((data) => {
        if (!ignore) {
          setDetail(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError(getErrorMessage(err, "Không thể tải chi tiết đơn đặt vé"));
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [open, bookingSummary]);

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`Đã sao chép ${label}`);
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(val);
  };

  const formatDateTime = (isoStr?: string | null) => {
    if (!isoStr) return "--";
    try {
      const d = new Date(isoStr);
      return d.toLocaleString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    } catch {
      return isoStr;
    }
  };

  const booking = detail || bookingSummary;
  if (!booking) return null;

  const statusCfg = BOOKING_STATUS_BADGE[booking.status];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      slotProps={{
        paper: {
          sx: { borderRadius: "16px", overflow: "hidden" },
        },
      }}
    >
      <DialogTitle className="flex items-center justify-between border-b border-gray-100 bg-gray-50/70 px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Ticket className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-base font-bold text-gray-900">
                {booking.bookingCode}
              </span>
              <Tooltip title="Sao chép mã đơn">
                <button
                  type="button"
                  onClick={() => handleCopy(booking.bookingCode, "mã đơn")}
                  className="rounded p-1 text-gray-400 hover:bg-gray-200 hover:text-gray-700"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </Tooltip>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusCfg.bg} ${statusCfg.text} ${statusCfg.border}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${statusCfg.dot}`} />
                {statusCfg.label}
              </span>
            </div>
            <p className="text-xs text-gray-500">
              Đặt lúc: {formatDateTime(booking.createdAt)}
            </p>
          </div>
        </div>
        <IconButton onClick={onClose} size="small" className="text-gray-400 hover:text-gray-700">
          <X className="h-5 w-5" />
        </IconButton>
      </DialogTitle>

      <DialogContent className="space-y-6 p-6">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            {error} (Đang hiển thị thông tin tóm tắt)
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-gray-100 bg-gray-50/60 p-4">
            <h4 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-500">
              <User className="h-4 w-4 text-indigo-500" />
              Khách hàng đặt vé
            </h4>
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Họ và tên:</span>
                <span className="font-semibold text-gray-900">
                  {booking.customerName || "Khách vãng lai"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1 text-gray-500">
                  <Mail className="h-3.5 w-3.5" /> Email:
                </span>
                <span className="font-medium text-gray-800">
                  {booking.customerEmail || "--"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1 text-gray-500">
                  <Phone className="h-3.5 w-3.5" /> Điện thoại:
                </span>
                <span className="font-medium text-gray-800">
                  {booking.customerPhone || "--"}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-gray-50/60 p-4">
            <h4 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-500">
              <Film className="h-4 w-4 text-indigo-500" />
              Phim & Suất chiếu
            </h4>
            <div className="flex gap-3">
              {booking.posterUrl ? (
                <div className="relative h-16 w-12 flex-shrink-0 overflow-hidden rounded-lg border border-gray-200">
                  <Image
                    src={booking.posterUrl}
                    alt={booking.movieTitle}
                    fill
                    className="object-cover"
                    unoptimized
                  />
                </div>
              ) : (
                <div className="flex h-16 w-12 flex-shrink-0 items-center justify-center rounded-lg bg-gray-200 text-gray-400">
                  <Film className="h-6 w-6" />
                </div>
              )}
              <div className="min-w-0 flex-1 space-y-1 text-sm">
                <p className="truncate font-bold text-gray-900" title={booking.movieTitle}>
                  {booking.movieTitle}
                </p>
                <div className="flex items-center gap-1.5 text-xs text-gray-600">
                  <MapPin className="h-3.5 w-3.5 flex-shrink-0 text-gray-400" />
                  <span className="truncate">{booking.cinemaName} • {booking.roomName}</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-indigo-700">
                  <Calendar className="h-3.5 w-3.5 flex-shrink-0" />
                  <span>{formatDateTime(booking.startTime)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 overflow-hidden">
          <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-4 py-3">
            <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-700">
              <Ticket className="h-4 w-4 text-indigo-600" />
              Danh sách ghế đặt ({booking.seatCount} ghế)
            </h4>
            <span className="text-xs font-semibold text-gray-500">
              {booking.seatCodes?.join(", ")}
            </span>
          </div>

          {loading ? (
            <div className="p-4 space-y-2">
              <Skeleton variant="rounded" height={36} />
              <Skeleton variant="rounded" height={36} />
            </div>
          ) : detail?.seats && detail.seats.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50/50 text-xs text-gray-500 uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Ghế</th>
                    <th className="px-4 py-2.5">Loại ghế</th>
                    <th className="px-4 py-2.5">Mã vé (Ticket)</th>
                    <th className="px-4 py-2.5">Check-in</th>
                    <th className="px-4 py-2.5 text-right">Giá vé</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {detail.seats.map((s, idx) => (
                    <tr key={idx} className="hover:bg-gray-50/70">
                      <td className="px-4 py-3 font-mono font-bold text-gray-900">
                        {s.seatRow}{s.seatColumn}
                      </td>
                      <td className="px-4 py-3 text-gray-600">{s.seatTypeName}</td>
                      <td className="px-4 py-3 font-mono text-xs text-indigo-600">
                        {s.ticketCode ? (
                          <span className="rounded bg-indigo-50 px-2 py-0.5">
                            {s.ticketCode}
                          </span>
                        ) : (
                          <span className="text-gray-400">Chưa cấp</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {s.isCheckedIn ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" /> Đã vào rạp
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                            <Clock className="h-3 w-3" /> Chưa check-in
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-gray-900">
                        {formatCurrency(s.price)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-4 text-center text-sm text-gray-500">
              {booking.status === "EXPIRED" || booking.status === "CANCELLED"
                ? "Đơn đã hết hạn hoặc đã hủy, thông tin ghế đã được giải phóng trả lại phòng chiếu."
                : `Ghế đã chọn: ${booking.seatCodes?.join(", ") || "--"}`}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-gray-100 bg-gray-50/60 p-4">
          <h4 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-500">
            <CreditCard className="h-4 w-4 text-indigo-500" />
            Thông tin thanh toán
          </h4>

          <div className="grid grid-cols-1 gap-4 text-sm md:grid-cols-2">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Phương thức:</span>
                <span className="font-semibold text-gray-800">
                  {detail?.payment?.method || (booking.status === "PAID" ? "VNPay" : "Chưa thanh toán")}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Mã giao dịch (TxnRef):</span>
                <span className="font-mono text-xs text-gray-700">
                  {detail?.payment?.txnRef || "--"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Cổng thanh toán:</span>
                <span className="font-mono text-xs text-gray-700">
                  {detail?.payment?.transactionId || "--"}
                </span>
              </div>
            </div>

            <div className="space-y-2 md:border-l md:border-gray-200 md:pl-4">
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Trạng thái thanh toán:</span>
                {booking.status === "PAID" ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-600">
                    <CheckCircle2 className="h-4 w-4" /> Thành công
                  </span>
                ) : booking.status === "PENDING" ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                    <Clock className="h-4 w-4" /> Chờ giao dịch
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-semibold text-rose-600">
                    <XCircle className="h-4 w-4" /> Thất bại / Đã hủy
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Thời gian thanh toán:</span>
                <span className="text-xs text-gray-800">
                  {formatDateTime(booking.paidAt || detail?.payment?.paidAt)}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-gray-200 pt-2">
                <span className="font-bold text-gray-700">Tổng thanh toán:</span>
                <span className="text-lg font-extrabold text-indigo-600">
                  {formatCurrency(booking.totalAmount)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>

      <div className="flex justify-end border-t border-gray-100 bg-gray-50 px-6 py-3">
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-50"
        >
          Đóng
        </button>
      </div>
    </Dialog>
  );
}
