"use client";

import { AlertCircle, RotateCcw } from "lucide-react";

interface ErrorStateProps {
  title?: string;
  error?: string;
  onRetry?: () => void;
}

export default function ErrorState({
  title = "Đã xảy ra sự cố",
  error = "Không thể tải dữ liệu từ máy chủ. Vui lòng kiểm tra lại kết nối mạng.",
  onRetry,
}: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-red-500/20 bg-red-950/10 p-8 text-center text-red-300">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-900/30 text-red-400">
        <AlertCircle className="h-6 w-6" />
      </div>

      <h3 className="mt-3.5 text-base font-bold text-red-200">{title}</h3>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-red-300/80">{error}</p>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#ff7218] px-4 py-2 text-xs font-bold text-white shadow-md transition hover:bg-[#e06413] active:scale-95"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Thử tải lại</span>
        </button>
      )}
    </div>
  );
}
