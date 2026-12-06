"use client";

import { useMemo } from "react";
import { Play, Calendar, Clock, ArrowLeft, Star } from "lucide-react";
import Link from "next/link";
import type { Movie } from "@/services/movieApi";

interface MovieHeroSectionProps {
  movie: Movie;
  onOpenTrailer: () => void;
  onBookTickets: () => void;
}

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "Chưa cập nhật";
  try {
    const parts = dateStr.split("-");
    if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
    return dateStr;
  } catch {
    return dateStr;
  }
}

function formatDuration(minutes: number | null | undefined): string {
  if (!minutes || minutes <= 0) return "Đang cập nhật";
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (hours > 0 && remainingMinutes > 0) {
    return `${hours}h ${remainingMinutes}m`;
  }
  if (hours > 0) return `${hours}h`;
  return `${remainingMinutes}m`;
}

function getBackdropImage(movie: Movie): string {
  const title = (movie.title || "").toLowerCase();
  if (title.includes("heo nam mong")) return "/image/banner/heonammong.jpg";
  if (title.includes("digger")) return "/image/banner/digger.jpg";
  if (title.includes("karaoke")) return "/image/banner/anmangkaraoke.jpg";
  if (title.includes("hoan hao")) return "/image/banner/anmangxemhoanhao.jpg";
  if (movie.posterUrl) return movie.posterUrl;
  return "/background.png";
}

function getAgeRatingBadge(rating: string | null | undefined) {
  if (!rating) return null;
  const normalized = rating.toUpperCase().trim();
  if (normalized === "P") {
    return <span className="rounded bg-emerald-600 px-2 py-0.5 text-xs font-black text-white shadow-sm">P</span>;
  }
  if (normalized === "C13" || normalized === "T13" || normalized === "13+") {
    return <span className="rounded bg-amber-500 px-2 py-0.5 text-xs font-black text-black shadow-sm">T13</span>;
  }
  if (normalized === "C16" || normalized === "T16" || normalized === "16+") {
    return <span className="rounded bg-[#ff7218] px-2 py-0.5 text-xs font-black text-white shadow-sm">T16</span>;
  }
  if (normalized === "C18" || normalized === "T18" || normalized === "18+") {
    return <span className="rounded bg-rose-600 px-2 py-0.5 text-xs font-black text-white shadow-sm">T18</span>;
  }
  return <span className="rounded bg-[#3d3933] px-2 py-0.5 text-xs font-bold text-white shadow-sm">{rating}</span>;
}

export default function MovieHeroSection({
  movie,
  onOpenTrailer,
  onBookTickets,
}: MovieHeroSectionProps) {
  const backdropUrl = getBackdropImage(movie);
  const ratingScore = Number(movie.averageRating || 0);

  const castMembers = useMemo(() => {
    if (!movie.castList) return [];
    return movie.castList
      .split(/[,;\n]/)
      .map((name) => name.trim())
      .filter((name) => name.length > 0);
  }, [movie.castList]);

  return (
    <div className="relative w-full overflow-hidden bg-[#181613] min-h-[600px] lg:min-h-[660px] flex items-center pt-24 sm:pt-28 pb-12">
      <div className="absolute inset-0 z-0 pointer-events-none">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={backdropUrl}
          alt={movie.title}
          className="h-full w-full object-cover object-center lg:object-right-top opacity-75 sm:opacity-85 transition-opacity duration-700"
          style={{ objectPosition: "center 25%" }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#181613] via-[#181613]/90 via-35% to-[#181613]/40" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#181613] via-[#181613]/30 via-20% to-transparent" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 w-full">
        <div className="mb-6">
          <Link
            href="/movies"
            className="inline-flex items-center gap-2 rounded-lg border border-[#36322b] bg-[#24221e]/80 px-3.5 py-1.5 text-xs font-semibold text-[#b8b3ab] backdrop-blur-sm transition hover:border-[#ff7218] hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Quay lại danh sách</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              {getAgeRatingBadge(movie.ageRating)}

              {movie.categories?.map((c) => (
                <span
                  key={c.id}
                  className="rounded-md border border-[#3a352c] bg-[#24221e]/80 px-2.5 py-0.5 text-xs font-medium text-[#d4cfc7]"
                >
                  {c.name}
                </span>
              ))}
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-wide uppercase leading-tight drop-shadow-md">
              {movie.title}
            </h1>

            <div className="flex flex-wrap items-center gap-5 text-xs sm:text-sm text-[#b8b3ab]">
              <div className="flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-[#ff7218]" />
                <span className="text-[#fefdfc] font-medium">{formatDate(movie.releaseDate)}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-[#ff7218]" />
                <span className="text-[#fefdfc] font-medium">{formatDuration(movie.durationMinutes)}</span>
              </div>
              {ratingScore > 0 && (
                <div className="flex items-center gap-1.5 text-amber-400 font-bold">
                  <Star className="h-4 w-4 fill-amber-400" />
                  <span>{ratingScore.toFixed(1)}/5</span>
                </div>
              )}
            </div>

            <p className="text-xs sm:text-sm text-[#d4cfc7] leading-relaxed max-w-2xl line-clamp-4 pt-1">
              {movie.description ||
                "Nội dung tóm tắt của bộ phim đang được ban biên tập Cinemê cập nhật. Quý khán giả vui lòng theo dõi thêm trên hệ thống."}
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-3">
              <button
                type="button"
                onClick={onOpenTrailer}
                className="flex items-center gap-2 rounded-lg bg-[#ff7218] px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-[#ff7218]/30 transition hover:bg-[#e06413] active:scale-98 cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Xem Trailer</span>
              </button>

              <button
                type="button"
                onClick={onBookTickets}
                className="flex items-center justify-center rounded-lg border border-white/60 bg-white/10 px-6 py-2.5 text-sm font-bold text-white backdrop-blur-xs transition hover:border-white hover:bg-white hover:text-black active:scale-98 cursor-pointer"
              >
                <span>Đặt Vé Ngay</span>
              </button>
            </div>

            <div className="pt-4 space-y-1.5 text-xs text-[#b8b3ab] border-t border-[#302c26]">
              <div>
                <span className="font-semibold text-white">Đạo diễn:</span>{" "}
                <span>{movie.director || "Đang cập nhật"}</span>
              </div>
              <div>
                <span className="font-semibold text-white">Quốc gia:</span>{" "}
                <span>{movie.language || "Việt Nam"}</span>
              </div>
              {castMembers.length > 0 && (
                <div>
                  <span className="font-semibold text-white">Diễn viên:</span>{" "}
                  <span className="leading-relaxed">{castMembers.join(", ")}</span>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-4 flex justify-center lg:justify-end">
            <div className="relative aspect-[2/3] w-[240px] sm:w-[280px] lg:w-[320px] overflow-hidden rounded-xl border border-[#38342e] shadow-2xl bg-[#1e1c18] group">
              {movie.posterUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={movie.posterUrl}
                  alt={movie.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center p-4 text-center text-xs text-[#8c867c]">
                  Chưa có poster chính thức
                </div>
              )}

              {ratingScore > 0 && (
                <div className="absolute bottom-3 right-0 z-10 flex items-center backdrop-trapezoid gap-1">
                  <span className="text-white text-xs font-bold">{ratingScore.toFixed(1)}</span>
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
