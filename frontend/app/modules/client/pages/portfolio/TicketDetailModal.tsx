"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { X } from "lucide-react";
import type { MyBooking } from "@/services/bookingApi";

interface TicketDetailModalProps {
  booking: MyBooking | null;
  onClose: () => void;
}

function formatMoney(amount: number) {
  return `${Math.round(amount || 0).toLocaleString("vi-VN")} đ`;
}

function formatShowtime(iso?: string | null) {
  if (!iso) return "--";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  return `${hh}:${mm} - ${dd}/${mo}/${d.getFullYear()}`;
}

export default function TicketDetailModal({
  booking,
  onClose,
}: TicketDetailModalProps) {
  const [qrUrl, setQrUrl] = useState("");

  useEffect(() => {
    if (!booking || booking.status !== "PAID") return;
    let active = true;

    QRCode.toDataURL(`CINEME:${booking.bookingCode}`, {
      width: 200,
      margin: 2,
    })
      .then((url) => {
        if (active) setQrUrl(url);
      })
      .catch(() => {
        if (active) setQrUrl("");
      });

    return () => {
      active = false;
    };
  }, [booking]);

  if (!booking) return null;

  const seatText =
    booking.seats.length > 0
      ? booking.seats
          .map((s) => `${s.seatRow}${String(s.seatColumn).padStart(2, "0")}`)
          .join(", ")
      : "Không có";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-[#3d3933] bg-[#24221e] p-6 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between border-b border-[#3d3933] pb-3">
          <h2 className="text-base font-bold">Chi tiết vé xem phim</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-[#b8b3ab] hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-2.5 text-sm">
          <div className="flex justify-between gap-4">
            <span className="text-[#b8b3ab]">Mã đơn:</span>
            <span className="font-mono font-semibold text-[#ff7218]">
              {booking.bookingCode}
            </span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-[#b8b3ab]">Phim:</span>
            <span className="text-right font-semibold">{booking.movieTitle}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-[#b8b3ab]">Rạp / Phòng:</span>
            <span className="text-right">
              {booking.cinemaName} - {booking.roomName}
            </span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-[#b8b3ab]">Suất chiếu:</span>
            <span>{formatShowtime(booking.startTime)}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-[#b8b3ab]">Ghế:</span>
            <span className="font-semibold text-[#ff7218]">{seatText}</span>
          </div>
          <div className="flex justify-between gap-4 border-t border-[#3d3933] pt-2.5">
            <span className="text-[#b8b3ab]">Tổng tiền:</span>
            <span className="font-bold text-[#ff7218]">
              {formatMoney(booking.totalAmount)}
            </span>
          </div>
        </div>

        {booking.status === "PAID" && (
          <div className="mt-5 flex flex-col items-center border-t border-[#3d3933] pt-5">
            <div className="rounded-lg bg-white p-2">
              {qrUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={qrUrl}
                  alt={`QR ${booking.bookingCode}`}
                  className="h-40 w-40"
                />
              ) : (
                <div className="flex h-40 w-40 items-center justify-center text-xs text-gray-500">
                  Đang tạo mã QR...
                </div>
              )}
            </div>
            <p className="mt-2 text-xs text-[#b8b3ab]">
              Đưa mã QR này cho nhân viên khi vào phòng chiếu
            </p>
          </div>
        )}

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#3d3933] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4d4840] cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
