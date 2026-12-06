"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Sparkles } from "lucide-react";
import { movieApiService, type Movie } from "@/services/movieApi";
import { showtimeApiService, type Showtime } from "@/services/showtimeApi";
import { getErrorMessage } from "@/lib/apiClient";
import MovieHeroSection from "./components/MovieHeroSection";
import MovieShowtimesSection, { type DateTabItem } from "./components/MovieShowtimesSection";
import MovieInfoSection from "./components/MovieInfoSection";
import ClientMovieCard from "../../components/ClientMovieCard";
import TrailerModal from "../../components/TrailerModal";
import { Skeleton } from "../../components/Loading";
import ErrorState from "../../components/ErrorState";

interface MovieDetailPageProps {
  movieId: string;
}

function generateUpcomingDates(daysCount = 10): DateTabItem[] {
  const dates: DateTabItem[] = [];
  const today = new Date();
  const dayNames = ["Chủ Nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];

  for (let i = 0; i < daysCount; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const dateStr = `${yyyy}-${mm}-${dd}`;

    const label = i === 0 ? "Hôm nay" : dayNames[d.getDay()];
    const subLabel = `${dd}/${mm}`;
    dates.push({ dateStr, label, subLabel, isToday: i === 0 });
  }
  return dates;
}

export default function MovieDetailPage({ movieId }: MovieDetailPageProps) {
  const router = useRouter();
  const idNumber = Number(movieId);
  const isInvalidId = isNaN(idNumber) || idNumber <= 0;

  const [movie, setMovie] = useState<Movie | null>(null);
  const [relatedMovies, setRelatedMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(!isInvalidId);
  const [error, setError] = useState<string | null>(
    isInvalidId ? "Mã phim không hợp lệ." : null
  );

  const [trailerData, setTrailerData] = useState<{
    url: string;
    title: string;
    ageRating?: string | null;
  } | null>(null);

  const upcomingDates = useMemo(() => generateUpcomingDates(10), []);
  const [selectedDate, setSelectedDate] = useState<string>(upcomingDates[0].dateStr);
  const [dateShowtimes, setDateShowtimes] = useState<Showtime[]>([]);
  const [loadingDateShowtimes, setLoadingDateShowtimes] = useState<boolean>(false);

  useEffect(() => {
    if (isInvalidId) return;

    let ignore = false;

    movieApiService
      .getById(idNumber)
      .then((data) => {
        if (ignore) return;
        setMovie(data);
        setError(null);
        setLoading(false);

        movieApiService
          .getMovies({ status: data.status, page: 0, size: 6 })
          .then((res) => {
            if (!ignore) {
              setRelatedMovies(
                (res.content || []).filter((m) => m.id !== idNumber).slice(0, 5)
              );
            }
          })
          .catch(() => {});
      })
      .catch((err) => {
        if (ignore) return;
        setError(
          getErrorMessage(err, "Không tìm thấy thông tin phim hoặc đã có lỗi kết nối.")
        );
        setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [idNumber, isInvalidId]);

  useEffect(() => {
    if (isInvalidId || !selectedDate) return;
    let ignore = false;
    setLoadingDateShowtimes(true);

    showtimeApiService
      .getShowtimesByMovie(idNumber, {
        date: selectedDate,
      })
      .then(async (list) => {
        if (ignore) return;
        if (Array.isArray(list) && list.length > 0) {
          setDateShowtimes(list);
          return;
        }

        try {
          const fallbackRes = await showtimeApiService.getShowtimes({
            movieId: idNumber,
            date: selectedDate,
            size: 100,
          });
          if (!ignore) {
            setDateShowtimes(fallbackRes?.content || []);
          }
        } catch {
          if (!ignore) setDateShowtimes(list || []);
        }
      })
      .catch(async () => {
        try {
          const fallbackRes = await showtimeApiService.getShowtimes({
            movieId: idNumber,
            date: selectedDate,
            size: 100,
          });
          if (!ignore) {
            setDateShowtimes(fallbackRes?.content || []);
          }
        } catch {
          if (!ignore) setDateShowtimes([]);
        }
      })
      .finally(() => {
        if (!ignore) setLoadingDateShowtimes(false);
      });

    return () => {
      ignore = true;
    };
  }, [idNumber, selectedDate, isInvalidId]);

  const showtimesByCinema = useMemo(() => {
    const map: Record<
      string,
      {
        cinemaId: number;
        cinemaName: string;
        cinemaAddress?: string | null;
        showtimes: Showtime[];
      }
    > = {};

    for (const st of dateShowtimes) {
      const key = `${st.cinemaId || st.cinemaName}`;
      if (!map[key]) {
        map[key] = {
          cinemaId: st.cinemaId,
          cinemaName: st.cinemaName || "Cinemê Rạp",
          cinemaAddress: st.cinemaAddress,
          showtimes: [],
        };
      }
      map[key].showtimes.push(st);
    }
    return Object.values(map);
  }, [dateShowtimes]);

  const handleBookingClick = () => {
    const el = document.getElementById("showtimes-section");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    } else if (movie) {
      router.push(`/showtimes?movieId=${movie.id}`);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#181613] text-[#fefdfc] pb-20">
        <div className="relative min-h-[560px] w-full bg-[#181613] flex items-center">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-4">
              <Skeleton className="h-6 w-16 rounded-md" />
              <Skeleton className="h-12 w-3/4 rounded-xl" />
              <div className="flex gap-4">
                <Skeleton className="h-5 w-28 rounded-md" />
                <Skeleton className="h-5 w-24 rounded-md" />
              </div>
              <Skeleton className="h-24 w-full rounded-xl" />
              <div className="flex gap-3 pt-2">
                <Skeleton className="h-10 w-32 rounded-lg" />
                <Skeleton className="h-10 w-28 rounded-lg" />
              </div>
            </div>
            <div className="lg:col-span-4 flex justify-center lg:justify-end">
              <Skeleton className="aspect-[2/3] w-[260px] sm:w-[300px] rounded-2xl" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !movie) {
    return (
      <div className="min-h-[70vh] bg-[#181613] text-[#fefdfc] flex items-center justify-center px-4 py-16">
        <div className="w-full max-w-lg space-y-6">
          <ErrorState
            title="Không tìm thấy phim"
            error={error || "Phim bạn đang tìm không tồn tại hoặc đã ngừng chiếu."}
            onRetry={() => router.push("/movies")}
          />
          <div className="text-center">
            <Link
              href="/movies"
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#ff7218] hover:underline"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Quay lại danh sách phim</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#181613] text-[#fefdfc] pb-24">
      <MovieHeroSection
        movie={movie}
        onOpenTrailer={() =>
          setTrailerData({
            url: movie.trailerUrl || "",
            title: movie.title,
            ageRating: movie.ageRating,
          })
        }
        onBookTickets={handleBookingClick}
      />

      <div className="relative py-4 overflow-hidden bg-gradient-to-r from-[#ea580c] via-[#ff7218] to-[#f59e0b] shadow-lg shadow-black/40">
        <div className="flex animate-marquee-left whitespace-nowrap text-white font-black text-sm sm:text-base tracking-widest uppercase select-none">
          {Array.from({ length: 8 }).map((_, i) => (
            <span key={i} className="mx-6 flex items-center gap-4">
              <span>★ CINEMÊ</span>
              <span>•</span>
              <span>ĐẶT VÉ NHANH CHÓNG</span>
              <span>•</span>
              <span>TRẢI NGHIỆM ĐỈNH CAO</span>
              <span>•</span>
              <span>CẢM ƠN BẠN ĐÃ CHỌN CINEMÊ</span>
            </span>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-12">
        <MovieShowtimesSection
          upcomingDates={upcomingDates}
          selectedDate={selectedDate}
          onSelectDate={(d) => {
            setSelectedDate(d);
            setLoadingDateShowtimes(true);
          }}
          showtimesByCinema={showtimesByCinema}
          loadingShowtimes={loadingDateShowtimes}
        />

{relatedMovies.length > 0 && (
          <section className="space-y-6 pt-10 border-t border-[#2e2a24]">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-xl sm:text-2xl font-black uppercase text-white tracking-wider">
                <Sparkles className="h-5 w-5 text-[#ff7218]" />
                <span>PHIM ĐỀ CỬ</span>
              </h2>
              <Link
                href="/movies"
                className="text-xs sm:text-sm font-bold text-[#ff7218] hover:underline"
              >
                Xem tất cả →
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:gap-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {relatedMovies.map((m) => (
                <ClientMovieCard
                  key={m.id}
                  movie={m}
                  onWatchTrailer={(url, title) => setTrailerData({ url, title })}
                />
              ))}
            </div>
          </section>
        )}
      </div>

      {trailerData && (
        <TrailerModal
          open
          trailerUrl={trailerData.url}
          title={trailerData.title}
          ageRating={trailerData.ageRating}
          onClose={() => setTrailerData(null)}
        />
      )}
    </div>
  );
}
