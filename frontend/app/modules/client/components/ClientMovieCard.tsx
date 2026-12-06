"use client";

import Link from "next/link";
import { Play, Star, Clock, Calendar, Ticket, Eye } from "lucide-react";
import type { Movie } from "@/services/movieApi";

interface ClientMovieCardProps {
  movie: Movie;
  onWatchTrailer?: (url: string, title: string) => void;
  showRank?: number;
}

function getAgeRatingBadge(rating: string | null | undefined) {
  if (!rating) return null;
  const normalized = rating.toUpperCase().trim();
  if (normalized === "P") {
    return (
      <span className="rounded bg-emerald-600 px-2 py-0.5 text-[11px] font-black tracking-wide text-white shadow-sm">
        P
      </span>
    );
  }
  if (normalized === "C13" || normalized === "T13" || normalized === "13+") {
    return (
      <span className="rounded bg-amber-500 px-2 py-0.5 text-[11px] font-black tracking-wide text-black shadow-sm">
        T13
      </span>
    );
  }
  if (normalized === "C16" || normalized === "T16" || normalized === "16+") {
    return (
      <span className="rounded bg-[#ff7218] px-2 py-0.5 text-[11px] font-black tracking-wide text-white shadow-sm">
        T16
      </span>
    );
  }
  if (normalized === "C18" || normalized === "T18" || normalized === "18+") {
    return (
      <span className="rounded bg-rose-600 px-2 py-0.5 text-[11px] font-black tracking-wide text-white shadow-sm">
        T18
      </span>
    );
  }
  return (
    <span className="rounded bg-[#3d3933] px-2 py-0.5 text-[11px] font-bold text-white shadow-sm">
      {rating}
    </span>
  );
}

function formatDate(dateStr: string | null | undefined) {
  if (!dateStr) return null;
  try {
    const parts = dateStr.split("-");
    if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
    return dateStr;
  } catch {
    return dateStr;
  }
}

export default function ClientMovieCard({
  movie,
  onWatchTrailer,
  showRank,
}: ClientMovieCardProps) {
  const isComingSoon = movie.status === "COMING_SOON";
  const ratingScore = Number(movie.averageRating || 0);

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-xl bg-[#1e1c18] border border-[#302c26] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#ff7218]/60 hover:shadow-xl hover:shadow-black/70">
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-[#141210]">
        {movie.posterUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={movie.posterUrl}
            alt={movie.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center text-xs text-[#b8b3ab]">
            <span>Chưa có poster</span>
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#1e1c18] via-[#1e1c18]/60 to-transparent" />

        {showRank !== undefined && (
          <div className="absolute top-2.5 left-2.5 z-10 flex h-8 w-8 items-center justify-center rounded-lg border border-[#ff7218]/60 bg-[#181613]/90 text-sm font-black text-[#ff7218] shadow-md">
            #{showRank}
          </div>
        )}

        <div className="absolute top-2.5 right-2.5 z-10">
          {getAgeRatingBadge(movie.ageRating)}
        </div>

        {ratingScore > 0 && (
          <div className="absolute bottom-2.5 right-0 z-10 flex items-center backdrop-trapezoid gap-1">
            <span className="text-white text-xs font-bold">{ratingScore.toFixed(1)}</span>
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
          </div>
        )}

        {movie.durationMinutes > 0 && (
          <div className="absolute bottom-2.5 left-2.5 z-10 flex items-center gap-1 text-[11px] font-medium text-[#fefdfc]/90 bg-black/60 backdrop-blur-xs px-2 py-0.5 rounded">
            <Clock className="h-3 w-3 text-[#ff7218]" />
            <span>{movie.durationMinutes}p</span>
          </div>
        )}

        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-black/55 opacity-0 backdrop-blur-[2px] transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
          {onWatchTrailer && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                const displayTitle = movie.ageRating
                  ? `${movie.title} (${movie.ageRating})`
                  : movie.title;
                onWatchTrailer(movie.trailerUrl || "", displayTitle);
              }}
              className="flex items-center gap-2 rounded-full bg-white/20 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition-all hover:bg-[#ff7218] hover:scale-105 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Trailer</span>
            </button>
          )}

          <Link
            href={`/movies/${movie.id}`}
            className="flex items-center gap-1.5 rounded-full border border-white/30 bg-black/50 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:border-[#ff7218] hover:text-[#ff7218]"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Chi tiết</span>
          </Link>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-3.5">
        <div>
          <p className="mb-1 line-clamp-1 text-[11px] font-medium text-[#b8b3ab]">
            {movie.categories?.map((c) => c.name).join(" • ") || "Phim điện ảnh"}
          </p>

          <h3 className="line-clamp-1 text-sm font-bold text-[#fefdfc] transition group-hover:text-[#ff7218]">
            <Link href={`/movies/${movie.id}`}>
              {movie.title}
            </Link>
          </h3>
        </div>

        <div className="mt-3 pt-2.5 border-t border-[#302c26]">
          {isComingSoon ? (
            <div className="flex items-center justify-between text-xs py-1">
              <span className="flex items-center gap-1 text-[11px] text-[#b8b3ab]">
                <Calendar className="h-3.5 w-3.5 text-[#ff7218]" />
                <span>Khởi chiếu:</span>
              </span>
              <span className="font-semibold text-[#fefdfc]">
                {formatDate(movie.releaseDate) || "Sắp có"}
              </span>
            </div>
          ) : (
            <Link
              href={`/movies/${movie.id}`}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#ff7218] py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#e06413] active:scale-98"
            >
              <Ticket className="h-3.5 w-3.5" />
              <span>Đặt vé</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
