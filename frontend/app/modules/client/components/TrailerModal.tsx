"use client";

import { useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

interface TrailerModalProps {
  open?: boolean;
  trailerUrl: string | null;
  title?: string;
  ageRating?: string | null;
  onClose: () => void;
}

const emptySubscribe = () => () => {};

// Tách YouTube video ID (11 ký tự) từ các dạng link watch, youtu.be, embed, shorts, live
export function getYoutubeId(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (/^[\w-]{11}$/.test(trimmed)) return trimmed;

  const match = trimmed.match(
    /(?:youtu\.be\/|[?&]v=|embed\/|shorts\/|live\/)([\w-]{11})/,
  );
  return match ? match[1] : null;
}

export default function TrailerModal({
  open,
  trailerUrl,
  title,
  ageRating,
  onClose,
}: TrailerModalProps) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const isOpen = open ?? trailerUrl !== null;

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isClient || !isOpen) return null;

  const youtubeId = getYoutubeId(trailerUrl);
  const displayTitle = title
    ? ageRating && !title.includes(`(${ageRating})`)
      ? `${title} (${ageRating})`
      : title
    : "Trailer phim";

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Trailer ${displayTitle}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 sm:p-8"
      onClick={onClose}
    >
      <div
        className="relative flex w-full max-w-4xl flex-col items-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-1.5 flex w-full justify-end">
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng trailer"
            className="p-1 text-white/85 transition hover:text-white cursor-pointer"
          >
            <X className="h-6 w-6 stroke-[1.75]" />
          </button>
        </div>

        <div className="relative aspect-video w-full overflow-hidden bg-black shadow-2xl">
          {youtubeId ? (
            <iframe
              src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&rel=0`}
              title={displayTitle}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="h-full w-full border-0"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center px-6 text-center">
              <p className="text-sm font-medium text-white/90 sm:text-base">
                Trailer cho bộ phim này đang được cập nhật.
              </p>
              <p className="mt-2 text-xs text-white/55">
                Vui lòng quay lại sau hoặc cập nhật đường dẫn YouTube hợp lệ trong trang quản trị.
              </p>
            </div>
          )}
        </div>

        <p className="mt-3 text-center text-xs font-medium uppercase tracking-wide text-white/90 sm:text-sm">
          {displayTitle}
        </p>
      </div>
    </div>,
    document.body,
  );
}
