"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Calendar,
  Clock,
  Film,
  Building2,
  MapPin,
  Ticket,
  ChevronRight,
  X,
  Globe,
  Search,
  Phone,
} from "lucide-react";
import { cinemaApiService, type Cinema } from "@/services/cinemaApi";
import { movieApiService, type Movie } from "@/services/movieApi";
import {
  showtimeApiService,
  type DailyMovieSchedule,
  type ShowtimeSlot,
} from "@/services/showtimeApi";
import { getErrorMessage } from "@/lib/apiClient";
import { Skeleton } from "../../components/Loading";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";

function toDateString(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const DAY_NAMES = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

function generateDateList(): Array<{
  value: string;
  dayNumber: string;
  dayName: string;
  monthName: string;
  isToday: boolean;
}> {
  const list = [];
  const today = new Date();

  for (let i = 0; i < 10; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const val = toDateString(d);
    list.push({
      value: val,
      dayNumber: String(d.getDate()).padStart(2, "0"),
      dayName: i === 0 ? "Hôm nay" : DAY_NAMES[d.getDay()],
      monthName: `Thg ${d.getMonth() + 1}`,
      isToday: i === 0,
    });
  }
  return list;
}

function formatTime(iso: string | null | undefined): string {
  if (!iso) return "--:--";
  try {
    const d = new Date(iso);
    if (!isNaN(d.getTime())) {
      const h = String(d.getHours()).padStart(2, "0");
      const m = String(d.getMinutes()).padStart(2, "0");
      return `${h}:${m}`;
    }
    const timePart = iso.split("T")[1];
    return timePart ? timePart.slice(0, 5) : iso;
  } catch {
    return iso;
  }
}

function formatCurrency(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) return "";
  return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(amount);
}

function isExpiredShowtime(startTimeIso: string, endTimeIso?: string): boolean {
  try {
    const now = Date.now();
    const stTime = new Date(startTimeIso).getTime();
    if (stTime <= now) return true;
    if (endTimeIso) {
      const edTime = new Date(endTimeIso).getTime();
      if (edTime <= now) return true;
    }
    return false;
  } catch {
    return false;
  }
}

function renderAgeBadge(rating: string | null | undefined) {
  if (!rating) return null;
  const normalized = rating.toUpperCase().trim();
  if (normalized === "P") {
    return (
      <span className="rounded bg-emerald-600 px-2 py-0.5 text-[10px] font-black text-white shadow-sm">
        P
      </span>
    );
  }
  if (normalized === "C13" || normalized === "T13" || normalized === "13+") {
    return (
      <span className="rounded bg-amber-500 px-2 py-0.5 text-[10px] font-black text-black shadow-sm">
        T13
      </span>
    );
  }
  if (normalized === "C16" || normalized === "T16" || normalized === "16+") {
    return (
      <span className="rounded bg-[#ff7218] px-2 py-0.5 text-[10px] font-black text-white shadow-sm">
        T16
      </span>
    );
  }
  if (normalized === "C18" || normalized === "T18" || normalized === "18+") {
    return (
      <span className="rounded bg-rose-600 px-2 py-0.5 text-[10px] font-black text-white shadow-sm">
        T18
      </span>
    );
  }
  return (
    <span className="rounded bg-[#3d3933] px-2 py-0.5 text-[10px] font-bold text-white shadow-sm">
      {rating}
    </span>
  );
}

export default function ShowtimesPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialMovieId = searchParams.get("movieId") ? Number(searchParams.get("movieId")) : null;
  const initialCinemaId = searchParams.get("cinemaId") ? Number(searchParams.get("cinemaId")) : null;

  const dateList = useMemo(() => generateDateList(), []);

  const [selectedDate, setSelectedDate] = useState<string>(dateList[0].value);
  const [selectedCinemaId, setSelectedCinemaId] = useState<number | null>(initialCinemaId);
  const [selectedMovieId, setSelectedMovieId] = useState<number | null>(initialMovieId);
  const [cinemaSearchQuery, setCinemaSearchQuery] = useState("");

  const [cinemas, setCinemas] = useState<Cinema[]>([]);
  const [movies, setMovies] = useState<Movie[]>([]);

  const [dailySchedules, setDailySchedules] = useState<DailyMovieSchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let ignore = false;
    Promise.allSettled([
      cinemaApiService.getAll("ACTIVE"),
      movieApiService.getMovies({ status: "NOW_SHOWING", page: 0, size: 10 }),
    ]).then(([cinemaRes, movieRes]) => {
      if (ignore) return;
      if (cinemaRes.status === "fulfilled") {
        const list = Array.isArray(cinemaRes.value) ? cinemaRes.value : [];
        setCinemas(list);
        if (!initialCinemaId && list.length > 0) {
          setSelectedCinemaId(list[0].id);
        }
      }
      if (movieRes.status === "fulfilled") {
        setMovies(movieRes.value.content || []);
      }
    });

    return () => {
      ignore = true;
    };
  }, [initialCinemaId]);

  useEffect(() => {
    let ignore = false;

    showtimeApiService
      .getDailySchedule({
        date: selectedDate,
        cinemaId: selectedCinemaId || undefined,
      })
      .then((data) => {
        if (ignore) return;
        setDailySchedules(data || []);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (ignore) return;
        setError(getErrorMessage(err, "Không thể tải danh sách lịch chiếu hôm nay."));
        setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [selectedCinemaId, selectedDate, reloadKey]);

  const filteredCinemas = useMemo(() => {
    const q = cinemaSearchQuery.trim().toLowerCase();
    if (!q) return cinemas;
    return cinemas.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.address && c.address.toLowerCase().includes(q)) ||
        (c.city && c.city.toLowerCase().includes(q))
    );
  }, [cinemas, cinemaSearchQuery]);

  const displayedMovies = useMemo(() => {
    if (!selectedMovieId) return dailySchedules;
    return dailySchedules.filter((m) => m.movieId === selectedMovieId);
  }, [dailySchedules, selectedMovieId]);

  const currentCinema = useMemo(() => {
    if (!selectedCinemaId) return null;
    return cinemas.find((c) => c.id === selectedCinemaId) || null;
  }, [cinemas, selectedCinemaId]);

  const currentMovie = useMemo(() => {
    if (!selectedMovieId) return null;
    return movies.find((m) => m.id === selectedMovieId) || null;
  }, [movies, selectedMovieId]);

  const handleSelectShowtime = (slot: ShowtimeSlot) => {
    if (slot.status !== "SCHEDULED") return;
    if (isExpiredShowtime(slot.startTime, slot.endTime)) return;
    router.push(`/booking/${slot.id}`);
  };

  return (
    <div className="min-h-screen bg-[#181613] text-[#fefdfc] pb-24">
      <div className="border-b border-[#2e2a24] bg-[#1d1b17]/80 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#ff7218] mb-1.5">
                <Ticket className="h-4 w-4" />
                <span>Cinemê Showtimes</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white uppercase">
                LỊCH CHIẾU PHIM
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-[#8e8a84] max-w-xl">
                Tra cứu toàn bộ lịch chiếu theo rạp và ngày để chọn khung giờ và đặt vé trực tuyến.
              </p>
            </div>

            {currentMovie && (
              <div className="flex items-center gap-2.5 rounded-lg border border-[#ff7218]/40 bg-[#ff7218]/10 px-3.5 py-2 text-xs text-white">
                <Film className="h-4 w-4 text-[#ff7218] shrink-0" />
                <span>
                  Đang lọc: <strong className="text-[#ff7218]">{currentMovie.title}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMovieId(null);
                    setLoading(true);
                  }}
                  className="ml-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-black/40 text-white/80 hover:bg-[#ff7218] hover:text-white cursor-pointer"
                  title="Xóa bộ lọc phim"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          <div className="lg:col-span-4 w-full min-w-0 rounded-xl border border-[#2e2a24] bg-[#1a1814] overflow-hidden shadow-lg relative lg:sticky lg:top-24 z-10">
            <div className="p-4 border-b border-[#2e2a24] space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-white text-sm uppercase tracking-wide">
                  <Building2 className="h-4 w-4 text-[#ff7218]" />
                  <span>Cụm rạp chiếu ({cinemas.length})</span>
                </div>
              </div>

              <div className="relative">
                <input
                  type="text"
                  value={cinemaSearchQuery}
                  onChange={(e) => setCinemaSearchQuery(e.target.value)}
                  placeholder="Tìm theo tên rạp..."
                  className="w-full rounded-lg border border-[#302c26] bg-[#22201c] py-2 pl-8 pr-7 text-xs text-white placeholder-[#8e8a84] focus:border-[#ff7218] focus:outline-none"
                />
                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#8e8a84]" />
                {cinemaSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setCinemaSearchQuery("")}
                    className="absolute right-2 top-2 text-[#8e8a84] hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="divide-y divide-[#26231e] max-h-[320px] lg:max-h-[520px] overflow-y-auto scrollbar-none">
              <button
                type="button"
                onClick={() => {
                  setSelectedCinemaId(null);
                  setLoading(true);
                }}
                className={`w-full p-4 text-left transition-all flex items-center justify-between gap-3 cursor-pointer ${
                  selectedCinemaId === null
                    ? "bg-[#ff7218]/15 border-l-4 border-l-[#ff7218]"
                    : "hover:bg-[#22201c]"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`flex h-8 w-8 items-center justify-center rounded-lg shrink-0 ${
                    selectedCinemaId === null ? "bg-[#ff7218] text-white" : "bg-[#22201c] text-[#8e8a84]"
                  }`}>
                    <Globe className="h-4 w-4" />
                  </div>
                  <div>
                    <div className={`font-bold text-xs sm:text-sm ${selectedCinemaId === null ? "text-[#ff7218]" : "text-white"}`}>
                      Tất cả cụm rạp
                    </div>
                    <div className="text-[11px] text-[#8e8a84]">
                      Toàn bộ hệ thống rạp Cinemê
                    </div>
                  </div>
                </div>

                <ChevronRight
                  className={`h-4 w-4 shrink-0 transition-transform ${
                    selectedCinemaId === null ? "text-[#ff7218] translate-x-1" : "text-[#8e8a84]/40"
                  }`}
                />
              </button>

              {filteredCinemas.map((cinema) => {
                const isSelected = selectedCinemaId === cinema.id;
                return (
                  <button
                    key={cinema.id}
                    type="button"
                    onClick={() => {
                      setSelectedCinemaId(cinema.id);
                      setLoading(true);
                    }}
                    className={`w-full p-4 text-left transition-all flex items-start justify-between gap-3 cursor-pointer ${
                      isSelected
                        ? "bg-[#ff7218]/15 border-l-4 border-l-[#ff7218]"
                        : "hover:bg-[#22201c]"
                    }`}
                  >
                    <div className="space-y-1">
                      <div className={`font-bold text-xs sm:text-sm ${isSelected ? "text-[#ff7218]" : "text-white"}`}>
                        {cinema.name}
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-[#8e8a84] line-clamp-1">
                        <MapPin className="h-3 w-3 shrink-0 text-[#ff7218]" />
                        <span>{cinema.address}</span>
                      </div>
                      {cinema.city && (
                        <span className="inline-block rounded bg-[#22201c] px-2 py-0.5 text-[10px] text-[#b8b3ab]">
                          {cinema.city}
                        </span>
                      )}
                    </div>

                    <ChevronRight
                      className={`h-4 w-4 shrink-0 transition-transform mt-1 ${
                        isSelected ? "text-[#ff7218] translate-x-1" : "text-[#8e8a84]/40"
                      }`}
                    />
                  </button>
                );
              })}

              {filteredCinemas.length === 0 && (
                <div className="p-6 text-center text-xs text-[#8e8a84]">
                  Không tìm thấy rạp nào khớp với &quot;{cinemaSearchQuery}&quot;
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-8 w-full min-w-0 space-y-6">
            <div className="rounded-xl border border-[#2e2a24] bg-[#1a1814] p-5 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                    <Building2 className="h-5 w-5 text-[#ff7218]" />
                    <span>{currentCinema ? currentCinema.name : "Tất cả các cụm rạp Cinemê"}</span>
                  </h2>
                  <p className="text-xs text-[#8e8a84] flex items-center gap-1.5 mt-1">
                    <MapPin className="h-3.5 w-3.5 text-[#ff7218] shrink-0" />
                    <span>
                      {currentCinema
                        ? `${currentCinema.address} • Hotline: ${currentCinema.hotline || "1900 6868"}`
                        : "Hiển thị tổng hợp lịch chiếu của toàn bộ hệ thống rạp"}
                    </span>
                  </p>
                </div>

                <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400 self-start sm:self-center shrink-0">
                  ● Đang mở bán vé
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-[#2e2a24] bg-[#1a1814] p-4 shadow-sm">
              <div className="flex items-center gap-2 mb-3 text-xs font-bold uppercase text-[#ff7218]">
                <Calendar className="h-4 w-4" />
                <span>Chọn ngày xem phim</span>
              </div>

              <div className="flex gap-2.5 overflow-x-auto pb-2 scrollbar-none">
                {dateList.map((item) => {
                  const isSelected = selectedDate === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => {
                        setSelectedDate(item.value);
                        setLoading(true);
                      }}
                      className={`flex flex-col items-center justify-center min-w-[76px] py-2.5 px-2 rounded-xl transition-all cursor-pointer border ${
                        isSelected
                          ? "bg-[#ff7218] border-[#ff7218] text-white shadow-md shadow-[#ff7218]/30 font-bold"
                          : "border-[#2e2a24] bg-[#22201c] text-[#b8b3ab] hover:border-[#ff7218]/50 hover:text-white"
                      }`}
                    >
                      {item.isToday ? (
                        <span
                          className={`text-[9px] px-1.5 py-0.2 rounded-full uppercase tracking-wider font-extrabold mb-0.5 ${
                            isSelected ? "bg-white text-[#ff7218]" : "bg-[#ff7218]/20 text-[#ff7218]"
                          }`}
                        >
                          Hôm nay
                        </span>
                      ) : (
                        <span className="text-[11px] font-semibold uppercase">{item.dayName}</span>
                      )}
                      <span className="text-xl sm:text-2xl font-black my-0.5">{item.dayNumber}</span>
                      <span className="text-[10px] font-medium opacity-80">{item.monthName}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {error && !loading && (
              <ErrorState
                title="Không thể tải lịch chiếu"
                error={error}
                onRetry={() => {
                  setLoading(true);
                  setReloadKey((k) => k + 1);
                }}
              />
            )}

            {loading && (
              <div className="space-y-6">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="rounded-xl border border-[#2e2a24] bg-[#1a1814] p-5 space-y-4">
                    <div className="flex gap-4">
                      <Skeleton className="h-32 w-24 rounded-lg shrink-0" />
                      <div className="space-y-2 flex-1">
                        <Skeleton className="h-6 w-1/2" />
                        <Skeleton className="h-4 w-1/3" />
                        <Skeleton className="h-4 w-1/4" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                      <Skeleton className="h-12 w-full rounded-lg" />
                      <Skeleton className="h-12 w-full rounded-lg" />
                      <Skeleton className="h-12 w-full rounded-lg" />
                      <Skeleton className="h-12 w-full rounded-lg" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!loading && !error && displayedMovies.length === 0 && (
              <div className="rounded-xl border border-[#2e2a24] bg-[#1a1814] p-12 text-center">
                <EmptyState
                  title="Không có lịch chiếu phim cho ngày này"
                  message="Hiện chưa có suất chiếu được xếp lịch cho ngày hoặc rạp đã chọn. Vui lòng chọn ngày chiếu khác."
                  actionLabel="Xem lịch chiếu hôm nay"
                  onAction={() => {
                    setSelectedDate(dateList[0].value);
                    setLoading(true);
                  }}
                />
              </div>
            )}

            {!loading && !error && displayedMovies.length > 0 && (
              <div className="space-y-4">
                {displayedMovies.map((movieItem) => (
                  <div
                    key={movieItem.movieId}
                    className="rounded-xl border border-[#2e2a24] bg-[#1a1814] p-4 sm:p-5 transition hover:border-[#ff7218]/40 shadow-md flex flex-col sm:flex-row gap-4 sm:gap-5"
                  >
                    <div className="relative aspect-[2/3] w-24 sm:w-28 md:w-32 overflow-hidden rounded-lg bg-[#22201c] shrink-0 border border-[#2e2a24] self-start">
                      {movieItem.posterUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={movieItem.posterUrl}
                          alt={movieItem.movieTitle}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[10px] text-[#8e8a84]">
                          Cinemê
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0 space-y-3">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          {renderAgeBadge(movieItem.ageRating)}
                          <h3 className="text-base sm:text-lg font-bold text-white hover:text-[#ff7218] transition">
                            <Link href={`/movies/${movieItem.movieId}`}>
                              {movieItem.movieTitle}
                            </Link>
                          </h3>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#8e8a84]">
                          {movieItem.durationMinutes && (
                            <span className="flex items-center gap-1 text-white font-medium">
                              <Clock className="h-3.5 w-3.5 text-[#ff7218]" />
                              <span>{movieItem.durationMinutes} phút</span>
                            </span>
                          )}
                          {movieItem.language && (
                            <span className="rounded bg-[#22201c] px-2 py-0.5 text-[11px] text-[#f0e3ca]">
                              {movieItem.language}
                            </span>
                          )}
                          {movieItem.subtitle && (
                            <span className="rounded bg-[#22201c] px-2 py-0.5 text-[11px] text-[#8e8a84]">
                              {movieItem.subtitle}
                            </span>
                          )}
                          <span className="text-[11px] text-[#736e67] hidden sm:inline">•</span>
                          <span className="text-[11px] text-[#8e8a84] hidden sm:inline">
                            2D Kỹ Thuật Số • Âm thanh Dolby 7.1
                          </span>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[#26231e] space-y-3">
                        {movieItem.cinemas.map((cinemaGroup) => (
                          <div key={cinemaGroup.cinemaId} className="space-y-2">
                            {!selectedCinemaId && (
                              <div className="flex items-center gap-1.5 text-xs font-bold text-[#e6e2dc]">
                                <Building2 className="h-3.5 w-3.5 text-[#ff7218] shrink-0" />
                                <span>{cinemaGroup.cinemaName}</span>
                                {cinemaGroup.cinemaAddress && (
                                  <span className="text-[11px] font-normal text-[#8e8a84] hidden md:inline truncate max-w-sm">
                                    • {cinemaGroup.cinemaAddress}
                                  </span>
                                )}
                              </div>
                            )}

                            <div className="flex flex-wrap gap-2 sm:gap-2.5">
                              {cinemaGroup.showtimes.map((slot) => {
                                const isExpired = isExpiredShowtime(slot.startTime, slot.endTime);
                                const isCancelled = slot.status === "CANCELLED";
                                const isFinished = slot.status === "FINISHED";
                                const isFull = slot.availableSeats !== undefined && slot.availableSeats <= 0;

                                if (isExpired || isFinished) {
                                  return (
                                    <div
                                      key={slot.id}
                                      title="Suất chiếu đã bắt đầu hoặc đã qua giờ"
                                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#2e2a24]/50 bg-[#141310] text-[#736e67] opacity-40 cursor-not-allowed text-xs"
                                    >
                                      <span className="font-bold line-through">
                                        {formatTime(slot.startTime)}
                                      </span>
                                      <span className="text-[10px]">~ {formatTime(slot.endTime)}</span>
                                      <span className="text-[10px]">• {slot.roomName}</span>
                                    </div>
                                  );
                                }

                                if (isCancelled) {
                                  return (
                                    <div
                                      key={slot.id}
                                      title="Suất chiếu đã bị hủy"
                                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-950/40 bg-red-950/10 text-red-400 opacity-40 cursor-not-allowed text-xs"
                                    >
                                      <span className="font-bold line-through">
                                        {formatTime(slot.startTime)}
                                      </span>
                                      <span className="text-[10px]">Hủy</span>
                                    </div>
                                  );
                                }

                                if (isFull) {
                                  return (
                                    <div
                                      key={slot.id}
                                      title="Suất chiếu đã bán hết vé"
                                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-900/40 bg-rose-950/20 text-rose-300 opacity-70 cursor-not-allowed text-xs"
                                    >
                                      <span className="font-bold">
                                        {formatTime(slot.startTime)}
                                      </span>
                                      <span className="text-[10px] font-medium text-rose-400">• Hết vé</span>
                                    </div>
                                  );
                                }

                                return (
                                  <button
                                    key={slot.id}
                                    type="button"
                                    onClick={() => handleSelectShowtime(slot)}
                                    className="group flex items-center gap-2 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-lg border border-[#3a352c] bg-[#1d1b17] hover:border-[#ff7218] hover:bg-[#ff7218] text-left transition cursor-pointer shadow-sm active:scale-95"
                                  >
                                    <div className="flex items-baseline gap-1">
                                      <span className="text-sm sm:text-base font-extrabold text-white group-hover:text-white transition">
                                        {formatTime(slot.startTime)}
                                      </span>
                                      <span className="text-[10px] text-[#8e8a84] group-hover:text-white/80 transition">
                                        ~ {formatTime(slot.endTime)}
                                      </span>
                                    </div>
                                    <div className="h-3.5 w-[1px] bg-[#3a352c] group-hover:bg-white/30" />
                                    <div className="flex items-center gap-1.5 text-[11px] text-[#8e8a84] group-hover:text-white/90">
                                      <span>{slot.roomName}</span>
                                      {slot.availableSeats !== undefined && (
                                        <span className="text-[10px] text-emerald-400 group-hover:text-white font-medium">
                                          ({slot.availableSeats} ghế)
                                        </span>
                                      )}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
