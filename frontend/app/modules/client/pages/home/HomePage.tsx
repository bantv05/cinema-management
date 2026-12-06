"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  Flame,
  Film,
  CalendarDays,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { movieApiService, type Movie } from "@/services/movieApi";
import { getErrorMessage } from "@/lib/apiClient";
import HeroBanner from "../../components/HeroBanner";
import AnimatedMarqueeRibbon from "../../components/AnimatedMarqueeRibbon";
import ClientMovieCard from "../../components/ClientMovieCard";
import MovieSearchBar from "../../components/MovieSearchBar";
import TrailerModal from "../../components/TrailerModal";
import Loading, { Skeleton } from "../../components/Loading";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";

export default function HomePage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [nowShowing, setNowShowing] = useState<Movie[]>([]);
  const [comingSoon, setComingSoon] = useState<Movie[]>([]);

  const [searchKeyword, setSearchKeyword] = useState("");

  const [trailerData, setTrailerData] = useState<{ url: string; title: string } | null>(null);

  useEffect(() => {
    let ignore = false;

    Promise.allSettled([
      movieApiService.getMovies({ status: "NOW_SHOWING", page: 0, size: 10 }),
      movieApiService.getMovies({ status: "COMING_SOON", page: 0, size: 10 }),
    ]).then(([nowShowingRes, comingSoonRes]) => {
      if (ignore) return;

      let hasSuccess = false;

      if (nowShowingRes.status === "fulfilled") {
        setNowShowing(nowShowingRes.value.content || []);
        hasSuccess = true;
      }
      if (comingSoonRes.status === "fulfilled") {
        setComingSoon(comingSoonRes.value.content || []);
        hasSuccess = true;
      }

      if (!hasSuccess && nowShowingRes.status === "rejected") {
        setError(getErrorMessage(nowShowingRes.reason, "Không thể kết nối máy chủ dữ liệu phim."));
      } else {
        setError(null);
      }
      setLoading(false);
    }).catch((err) => {
      if (ignore) return;
      setError(getErrorMessage(err, "Đã xảy ra sự cố khi tải danh sách phim từ máy chủ."));
      setLoading(false);
    });

    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  const filteredNowShowing = useMemo(() => {
    if (!searchKeyword.trim()) return nowShowing;
    const term = searchKeyword.toLowerCase().trim();
    return nowShowing.filter(
      (m) =>
        m.title.toLowerCase().includes(term) ||
        m.director?.toLowerCase().includes(term) ||
        m.castList?.toLowerCase().includes(term),
    );
  }, [nowShowing, searchKeyword]);

  const filteredComingSoon = useMemo(() => {
    if (!searchKeyword.trim()) return comingSoon;
    const term = searchKeyword.toLowerCase().trim();
    return comingSoon.filter(
      (m) =>
        m.title.toLowerCase().includes(term) ||
        m.director?.toLowerCase().includes(term) ||
        m.castList?.toLowerCase().includes(term),
    );
  }, [comingSoon, searchKeyword]);

  const featuredMovies = useMemo(() => {
    const combined = [...nowShowing, ...comingSoon];
    const uniqueMap = new Map<number, Movie>();
    combined.forEach((m) => uniqueMap.set(m.id, m));
    const list = Array.from(uniqueMap.values());

    return list
      .sort((a, b) => Number(b.averageRating || 0) - Number(a.averageRating || 0))
      .slice(0, 5);
  }, [nowShowing, comingSoon]);

  const heroMovies = useMemo(() => {
    if (nowShowing.length > 0) return nowShowing.slice(0, 5);
    if (comingSoon.length > 0) return comingSoon.slice(0, 5);
    return [];
  }, [nowShowing, comingSoon]);

  const totalSearchResults = filteredNowShowing.length + filteredComingSoon.length;

  const handleOpenTrailer = (url: string, title: string) => {
    setTrailerData({ url, title });
  };

  const handleCloseTrailer = () => {
    setTrailerData(null);
  };

  const handleRetry = () => {
    setLoading(true);
    setReloadKey((k) => k + 1);
  };

  return (
    <div className="w-full">
      {error && !loading && (
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <ErrorState
            title="Chưa thể tải dữ liệu phim"
            error={error}
            onRetry={handleRetry}
          />
        </div>
      )}

      {loading && (
        <div className="w-full space-y-12">
          <div className="h-[560px] w-full animate-pulse bg-[#1e1c18] flex items-center justify-center">
            <Loading text="Đang đồng bộ dữ liệu phim rạp Cinemê..." size="lg" />
          </div>

          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
            <Skeleton className="h-12 w-full max-w-md" />
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="space-y-3">
                  <Skeleton className="aspect-[2/3] w-full rounded-xl" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {!loading && !error && (
        <>
          {heroMovies.length > 0 && !searchKeyword.trim() && (
            <HeroBanner
              movies={heroMovies}
              onWatchTrailer={handleOpenTrailer}
            />
          )}

          {!searchKeyword.trim() && <AnimatedMarqueeRibbon />}

          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-16">
            <section aria-label="Tìm kiếm phim">
              <div className="mx-auto max-w-2xl">
                <MovieSearchBar
                  value={searchKeyword}
                  onChange={setSearchKeyword}
                  totalFound={searchKeyword.trim() ? totalSearchResults : undefined}
                />
              </div>
            </section>

            {searchKeyword.trim() && totalSearchResults === 0 && (
              <EmptyState
                title="Không tìm thấy phim phù hợp"
                message={`Không có phim nào khớp với từ khóa "${searchKeyword}". Vui lòng thử tìm kiếm với tên phim khác.`}
                actionLabel="Xóa bộ lọc tìm kiếm"
                onAction={() => setSearchKeyword("")}
              />
            )}

            {!searchKeyword.trim() && featuredMovies.length > 0 && (
              <section aria-labelledby="featured-movies-heading" className="scroll-mt-24">
                <div className="mb-6 flex items-end justify-between border-b border-[#3d3933] pb-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#ff7218]">
                      <Flame className="h-4 w-4 fill-[#ff7218]" />
                      <span>ĐÁNH GIÁ CAO NHẤT</span>
                    </div>
                    <h2
                      id="featured-movies-heading"
                      className="mt-1 text-2xl font-black text-[#fefdfc] uppercase sm:text-3xl"
                    >
                      Phim Nổi Bật
                    </h2>
                  </div>

                  <span className="text-xs font-semibold text-[#b8b3ab]">
                    Bảng xếp hạng bình chọn từ khán giả
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 lg:gap-6">
                  {featuredMovies.map((movie, index) => (
                    <ClientMovieCard
                      key={movie.id}
                      movie={movie}
                      showRank={index + 1}
                      onWatchTrailer={handleOpenTrailer}
                    />
                  ))}
                </div>
              </section>
            )}

            {(filteredNowShowing.length > 0 || !searchKeyword.trim()) && (
              <section id="now-showing" aria-labelledby="now-showing-heading" className="scroll-mt-24">
                <div className="mb-6 flex items-end justify-between border-b border-[#3d3933] pb-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#ff7218]">
                      <Film className="h-4 w-4" />
                      <span>RẠP ĐANG TRÌNH CHIẾU</span>
                    </div>
                    <h2
                      id="now-showing-heading"
                      className="mt-1 text-2xl font-black text-[#fefdfc] uppercase sm:text-3xl"
                    >
                      Phim Đang Chiếu
                    </h2>
                  </div>

                  <Link
                    href="/movies"
                    className="group inline-flex items-center gap-1.5 text-xs font-bold text-[#ff7218] hover:text-[#e06413] hover:underline"
                  >
                    <span>Xem tất cả ({filteredNowShowing.length})</span>
                    <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
                  </Link>
                </div>

                {filteredNowShowing.length === 0 ? (
                  <EmptyState
                    title="Chưa có phim đang chiếu"
                    message="Lịch chiếu phim đang được rạp cập nhật. Vui lòng quay lại sau!"
                  />
                ) : (
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 lg:gap-6">
                    {filteredNowShowing.map((movie) => (
                      <ClientMovieCard
                        key={movie.id}
                        movie={movie}
                        onWatchTrailer={handleOpenTrailer}
                      />
                    ))}
                  </div>
                )}
              </section>
            )}

            {(filteredComingSoon.length > 0 || !searchKeyword.trim()) && (
              <section id="coming-soon" aria-labelledby="coming-soon-heading" className="scroll-mt-24">
                <div className="mb-6 flex items-end justify-between border-b border-[#3d3933] pb-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#ffa43c]">
                      <CalendarDays className="h-4 w-4" />
                      <span>SẮP KHỞI CHIẾU</span>
                    </div>
                    <h2
                      id="coming-soon-heading"
                      className="mt-1 text-2xl font-black text-[#fefdfc] uppercase sm:text-3xl"
                    >
                      Phim Sắp Chiếu
                    </h2>
                  </div>

                  <span className="text-xs font-medium text-[#b8b3ab]">
                    Các siêu phẩm bom tấn sắp ra mắt
                  </span>
                </div>

                {filteredComingSoon.length === 0 ? (
                  <EmptyState
                    icon={<Sparkles className="h-7 w-7" />}
                    title="Chưa có phim sắp chiếu"
                    message="Thông tin các phim sắp ra mắt của tháng tới đang được cập nhật."
                  />
                ) : (
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 lg:gap-6">
                    {filteredComingSoon.map((movie) => (
                      <ClientMovieCard
                        key={movie.id}
                        movie={movie}
                        onWatchTrailer={handleOpenTrailer}
                      />
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>
        </>
      )}

      <TrailerModal
        open={Boolean(trailerData)}
        trailerUrl={trailerData?.url || null}
        title={trailerData?.title}
        onClose={handleCloseTrailer}
      />
    </div>
  );
}
