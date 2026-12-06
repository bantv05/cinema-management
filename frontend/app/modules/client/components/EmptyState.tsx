"use client";

import Link from "next/link";
import { Film, ArrowRight } from "lucide-react";

interface EmptyStateProps {
  title?: string;
  message?: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}

export default function EmptyState({
  title = "Không có dữ liệu",
  message = "Hiện chưa có thông tin nào để hiển thị trong mục này.",
  actionLabel,
  actionHref,
  onAction,
  icon,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#3d3933] bg-[#24221e]/50 p-12 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#2d2a25] text-[#ff7218] shadow-inner">
        {icon || <Film className="h-7 w-7" />}
      </div>

      <h3 className="mt-4 text-base font-bold text-[#fefdfc]">{title}</h3>
      <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-[#b8b3ab]">
        {message}
      </p>

      {(actionLabel && actionHref) && (
        <Link
          href={actionHref}
          className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-[#ff7218] px-4 py-2 text-xs font-bold text-white shadow-md shadow-[#ff7218]/20 transition hover:bg-[#e06413] active:scale-95"
        >
          <span>{actionLabel}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      )}

      {(actionLabel && onAction && !actionHref) && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-[#ff7218] px-4 py-2 text-xs font-bold text-white shadow-md shadow-[#ff7218]/20 transition hover:bg-[#e06413] active:scale-95"
        >
          <span>{actionLabel}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
