"use client";

import { useEffect, useSyncExternalStore, useCallback } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Check, X } from "lucide-react";

interface BookingSuccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  bookingCode?: string;
  totalAmount?: number;
  hotline?: string;
  movieTitle?: string;
  cinemaName?: string;
  roomName?: string;
  startTime?: string;
  seatNames?: string;
  email?: string;
}

const emptySubscribe = () => () => {};

export default function BookingSuccessModal({
  isOpen,
  onClose,
  bookingCode,
  hotline = "1900 6868",
}: BookingSuccessModalProps) {
  const isClient = useSyncExternalStore(emptySubscribe, () => true, () => false);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    },
    [onClose],
  );

  useEffect(() => {
    if (!isOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, handleKeyDown]);

  if (!isClient || !isOpen) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-success-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[620px] rounded-2xl bg-[#282520] border-2 border-emerald-500/40 p-8 sm:p-12 shadow-2xl animate-in zoom-in-95 duration-200 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="absolute right-4 top-4 rounded-lg p-1 text-[#8c867c] hover:bg-[#353029] hover:text-white transition cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center">
          <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg">
            <Check className="h-10 w-10 stroke-[3]" />
            <div className="absolute -inset-1.5 rounded-full border-2 border-emerald-400/80 border-t-transparent -rotate-45" />
          </div>
        </div>

        <h2
          id="booking-success-title"
          className="text-xl sm:text-2xl font-bold text-emerald-500 mb-3 tracking-wide"
        >
          Thanh toán thành công
        </h2>

        <p className="text-xs sm:text-sm text-[#b8b3ab] mb-1.5 leading-relaxed">
          Thanh toán thành công, vé xem phim của bạn đã được xác nhận.
          {bookingCode && (
            <span className="block mt-1">
              Mã vé: <strong className="text-[#ff7218] font-mono">{bookingCode}</strong>
            </span>
          )}
        </p>
        <p className="text-xs sm:text-sm text-[#8c867c] mb-7 leading-relaxed">
          Nếu cần hỗ trợ thêm, vui lòng liên hệ hotline:{" "}
          <strong className="text-white font-bold">{hotline}</strong>
        </p>

        <div className="flex items-center justify-center gap-3">
          <Link
            href="/"
            onClick={onClose}
            className="inline-flex items-center justify-center rounded-lg bg-[#6b7280] hover:bg-[#4b5563] text-white px-8 py-2.5 text-sm font-semibold transition active:scale-95 cursor-pointer min-w-[130px]"
          >
            Trang chủ
          </Link>
          <Link
            href="/movies"
            onClick={onClose}
            className="inline-flex items-center justify-center rounded-lg bg-[#ff7218] hover:bg-[#ea580c] text-white px-6 py-2.5 text-sm font-bold transition active:scale-95 cursor-pointer"
          >
            Xem lịch chiếu khác
          </Link>
        </div>
      </div>
    </div>,
    document.body,
  );
}
