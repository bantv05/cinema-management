"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Play,
  Star,
  Ticket,
  Info,
} from "lucide-react";
import type { Movie } from "@/services/movieApi";

interface HeroBannerProps {
  movies: Movie[];
  onWatchTrailer?: (url: string, title: string) => void;
}

export default function HeroBanner({ movies, onWatchTrailer }: HeroBannerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const heroMovies = movies.slice(0, 5);
  const total = heroMovies.length;

  useEffect(() => {
    if (total <= 1 || isPaused) return;

    timeoutRef.current = setTimeout(() => {
      setCurrentIndex((prev) => (prev + 1) % total);
    }, 5500);

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [currentIndex, total, isPaused]);

  if (total === 0) return null;

  const currentMovie = heroMovies[currentIndex];

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + total) % total);
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % total);
  };

  return (
    <section
      aria-label="Phim tâm điểm"
      className="relative w-full overflow-hidden bg-[#1e1c18]"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="relative min-h-[600px] sm:min-h-[660px] lg:min-h-[700px] flex items-center pt-28 sm:pt-32 pb-14">
        <div className="absolute inset-0 z-0">
          {heroMovies.map((movie, index) => (
            <div
              key={movie.id}
              className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                index === currentIndex ? "opacity-100 scale-100" : "opacity-0 scale-105 pointer-events-none"
              }`}
            >
              {movie.posterUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={movie.posterUrl}
                  alt={movie.title}
                  className="h-full w-full object-cover object-center md:object-right-top opacity-80 transition-transform duration-7000 ease-out"
                />
              ) : (
                <div className="h-full w-full bg-[#1e1c18]" />
              )}
            </div>
          ))}

          <div className="absolute inset-0 bg-gradient-to-r from-black/95 via-black/60 via-40% to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1e1c18] via-[#1e1c18]/25 via-20% to-transparent" />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <div className="mb-4 flex flex-wrap items-center gap-2.5">
              {currentMovie.ageRating && (
                <span className="rounded bg-[#ff7218] px-2 py-0.5 text-xs font-black text-black">
                  {currentMovie.ageRating}
                </span>
              )}

              {currentMovie.durationMinutes > 0 && (
                <span className="flex items-center gap-1 text-xs font-semibold text-[#b8b3ab]">
                  <Clock className="h-3.5 w-3.5 text-[#ff7218]" />
                  <span>{currentMovie.durationMinutes} phút</span>
                </span>
              )}

              <span className="flex items-center gap-1 text-xs font-bold text-amber-400">
                <Star className="h-3.5 w-3.5 fill-amber-400" />
                <span>{Number(currentMovie.averageRating || 0).toFixed(1)}/10</span>
              </span>

              {currentMovie.categories?.slice(0, 3).map((cat) => (
                <span
                  key={cat.id}
                  className="rounded border border-[#3d3933] bg-[#2d2a25]/80 px-2 py-0.5 text-[11px] font-medium text-[#fefdfc]"
                >
                  {cat.name}
                </span>
              ))}
            </div>

            <h1 className="text-3xl font-black tracking-tight text-[#fefdfc] uppercase sm:text-5xl lg:text-6xl drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)]">
              {currentMovie.title}
            </h1>

            <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-[#fefdfc]/90 sm:text-base drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
              {currentMovie.description || "Trải nghiệm siêu phẩm điện ảnh với công nghệ trình chiếu âm thanh vòm sống động và màn hình sắc nét tại hệ thống rạp Cinemê."}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href={`/movies/${currentMovie.id}`}
                className="flex items-center gap-2 rounded-xl bg-[#ff7218] px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#ff7218]/30 transition-all duration-200 hover:bg-[#e06413] active:scale-95"
              >
                <Ticket className="h-4 w-4" />
                <span>Đặt vé</span>
              </Link>

              <Link
                href={`/movies/${currentMovie.id}`}
                className="flex items-center gap-2 rounded-xl border border-[#3d3933] bg-[#2d2a25]/90 px-6 py-3.5 text-sm font-semibold text-[#fefdfc] shadow-sm transition hover:border-[#ff7218] hover:text-[#ff7218] active:scale-95"
              >
                <Info className="h-4 w-4 text-[#ff7218]" />
                <span>Xem chi tiết</span>
              </Link>

              {onWatchTrailer && (
                <button
                  type="button"
                  onClick={() => {
                    const displayTitle = currentMovie.ageRating
                      ? `${currentMovie.title} (${currentMovie.ageRating})`
                      : currentMovie.title;
                    onWatchTrailer(currentMovie.trailerUrl || "", displayTitle);
                  }}
                  className="flex items-center gap-2 rounded-xl border border-transparent px-4 py-3.5 text-sm font-semibold text-[#fefdfc]/90 transition hover:text-[#ff7218] cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-current text-[#ff7218]" />
                  <span>Xem Trailer</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {total > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Phim trước"
              className="absolute left-4 top-1/2 z-20 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full border border-[#3d3933] bg-black/50 text-[#fefdfc] backdrop-blur-xs transition hover:border-[#ff7218] hover:bg-[#ff7218] hover:text-black cursor-pointer"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>

            <button
              type="button"
              onClick={handleNext}
              aria-label="Phim tiếp theo"
              className="absolute right-4 top-1/2 z-20 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full border border-[#3d3933] bg-black/50 text-[#fefdfc] backdrop-blur-xs transition hover:border-[#ff7218] hover:bg-[#ff7218] hover:text-black cursor-pointer"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </>
        )}

        {total > 1 && (
          <div className="absolute bottom-6 left-1/2 z-20 -translate-x-1/2 flex items-center gap-2">
            {heroMovies.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                aria-label={`Chuyển tới phim ${idx + 1}`}
                className={`h-2 transition-all duration-300 rounded-full cursor-pointer ${
                  idx === currentIndex
                    ? "w-8 bg-[#ff7218]"
                    : "w-2 bg-white/30 hover:bg-white/60"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
