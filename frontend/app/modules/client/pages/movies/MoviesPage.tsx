"use client";

import { useEffect, useState, useMemo } from "react";
import {
  Search,
  X,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
} from "lucide-react";
import {
  movieApiService,
  type Movie,
  type MovieStatus,
} from "@/services/movieApi";
import { categoryApiService, type Category } from "@/services/categoryApi";
import { getErrorMessage } from "@/lib/apiClient";
import ClientMovieCard from "../../components/ClientMovieCard";
import TrailerModal from "../../components/TrailerModal";
import { Skeleton } from "../../components/Loading";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";

type ActiveTab = "NOW_SHOWING" | "COMING_SOON" | "ALL";

export default function MoviesPage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("NOW_SHOWING");
  const [searchKeyword, setSearchKeyword] = useState("");
  const [submittedKeyword, setSubmittedKeyword] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);

  const [movies, setMovies] = useState<Movie[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [trailerData, setTrailerData] = useState<{ url: string; title: string } | null>(null);

  useEffect(() => {
    let ignore = false;
    categoryApiService
      .getAll()
      .then((res) => {
        if (!ignore && Array.isArray(res)) {
          setCategories(res);
        }
      })
      .catch((err) => {
        console.warn("Không thể tải danh sách thể loại:", err);
      });

    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    let ignore = false;

    const statusParam: MovieStatus | undefined =
      activeTab === "ALL" ? undefined : activeTab;

    movieApiService
      .getMovies({
        status: statusParam,
        keyword: submittedKeyword.trim() || undefined,
        page: currentPage,
        size: 10,
      })
      .then((res) => {
        if (ignore) return;
        setMovies(res.content || []);
        setTotalPages(res.totalPages || 1);
        setTotalElements(res.totalElements || 0);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (ignore) return;
        setError(getErrorMessage(err, "Không thể tải danh sách phim từ máy chủ."));
        setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [activeTab, submittedKeyword, currentPage, reloadKey]);

  const handleTabChange = (tab: ActiveTab) => {
    setActiveTab(tab);
    setCurrentPage(0);
    setLoading(true);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(0);
    setLoading(true);
    setSubmittedKeyword(searchKeyword);
  };

  const handleClearSearch = () => {
    setSearchKeyword("");
    setSubmittedKeyword("");
    setCurrentPage(0);
    setLoading(true);
  };

  const displayedMovies = useMemo(() => {
    if (!selectedCategoryId) return movies;
    return movies.filter((m) =>
      m.categories?.some((c) => c.id === selectedCategoryId),
    );
  }, [movies, selectedCategoryId]);

  const handleOpenTrailer = (url: string, title: string) => {
    setTrailerData({ url, title });
  };

  const handleRetry = () => {
    setLoading(true);
    setReloadKey((k) => k + 1);
  };

  return (
    <div className="min-h-screen bg-[#181613] text-[#fefdfc] pb-24">
      <div className="border-b border-[#2e2a24] bg-[#1d1b17]/80 backdrop-blur-md sticky top-0 z-30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pt-6 pb-2 sm:pb-0">
            <div className="flex items-center gap-6 sm:gap-8 overflow-x-auto scrollbar-none">
              <span className="text-xl sm:text-2xl font-black tracking-wider text-white pb-3.5 shrink-0">
                PHIM
              </span>

              <button
                type="button"
                onClick={() => handleTabChange("NOW_SHOWING")}
                className={`pb-3.5 text-base sm:text-lg font-semibold transition-colors cursor-pointer shrink-0 ${
                  activeTab === "NOW_SHOWING"
                    ? "text-[#ff7218] border-b-2 border-[#ff7218]"
                    : "text-[#b8b3ab] hover:text-white border-b-2 border-transparent"
                }`}
              >
                Đang chiếu
              </button>

              <button
                type="button"
                onClick={() => handleTabChange("COMING_SOON")}
                className={`pb-3.5 text-base sm:text-lg font-semibold transition-colors cursor-pointer shrink-0 ${
                  activeTab === "COMING_SOON"
                    ? "text-[#ff7218] border-b-2 border-[#ff7218]"
                    : "text-[#b8b3ab] hover:text-white border-b-2 border-transparent"
                }`}
              >
                Sắp chiếu
              </button>

              <button
                type="button"
                onClick={() => handleTabChange("ALL")}
                className={`pb-3.5 text-base sm:text-lg font-semibold transition-colors cursor-pointer shrink-0 ${
                  activeTab === "ALL"
                    ? "text-[#ff7218] border-b-2 border-[#ff7218]"
                    : "text-[#b8b3ab] hover:text-white border-b-2 border-transparent"
                }`}
              >
                Tất cả phim
              </button>
            </div>

            <form
              onSubmit={handleSearchSubmit}
              className="relative w-full md:w-72 pb-3.5 sm:pb-3"
              role="search"
            >
              <input
                type="text"
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                placeholder="Tìm tên phim..."
                className="w-full rounded-lg border border-[#36322b] bg-[#24221e] py-2 pl-9 pr-8 text-sm text-white placeholder-[#8e8a84] transition focus:border-[#ff7218] focus:outline-hidden focus:ring-1 focus:ring-[#ff7218]"
              />
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#8e8a84]" />
              {searchKeyword && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="Xóa tìm kiếm"
                  className="absolute right-2.5 top-2.5 text-[#8e8a84] hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </form>
          </div>
        </div>
      </div>

      <div className="border-b border-[#26231e] bg-[#181613]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-none text-xs">
            <span className="flex items-center gap-1.5 font-medium text-[#8e8a84] shrink-0 mr-1">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#ff7218]" />
              <span>Thể loại:</span>
            </span>

            <button
              type="button"
              onClick={() => setSelectedCategoryId(null)}
              className={`rounded-full px-3.5 py-1 font-medium transition shrink-0 cursor-pointer ${
                selectedCategoryId === null
                  ? "bg-[#ff7218]/15 border border-[#ff7218] text-[#ff7218]"
                  : "border border-[#302c26] bg-[#1e1c18] text-[#b8b3ab] hover:border-[#ff7218]/40 hover:text-white"
              }`}
            >
              Tất cả
            </button>

            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() =>
                  setSelectedCategoryId((prev) => (prev === cat.id ? null : cat.id))
                }
                className={`rounded-full px-3.5 py-1 font-medium transition shrink-0 cursor-pointer ${
                  selectedCategoryId === cat.id
                    ? "bg-[#ff7218]/15 border border-[#ff7218] text-[#ff7218]"
                    : "border border-[#302c26] bg-[#1e1c18] text-[#b8b3ab] hover:border-[#ff7218]/40 hover:text-white"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-8">
        {error && !loading && (
          <div className="py-16">
            <ErrorState
              title="Không thể tải danh sách phim"
              error={error}
              onRetry={handleRetry}
            />
          </div>
        )}

        {loading && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-4 w-20" />
            </div>
            <div className="grid grid-cols-2 gap-4 sm:gap-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="space-y-3 rounded-xl border border-[#2e2a24] bg-[#1e1c18] p-3">
                  <Skeleton className="aspect-[2/3] w-full rounded-lg" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                  <Skeleton className="h-8 w-full rounded-md" />
                </div>
              ))}
            </div>
          </div>
        )}

        {!loading && !error && displayedMovies.length === 0 && (
          <div className="py-20">
            <EmptyState
              title="Không có phim nào"
              message={
                submittedKeyword.trim()
                  ? `Không tìm thấy kết quả phù hợp với từ khóa "${submittedKeyword}".`
                  : "Hiện tại chưa có phim trong danh mục này. Vui lòng quay lại sau!"
              }
              actionLabel="Xóa bộ lọc tìm kiếm"
              onAction={() => {
                setSearchKeyword("");
                setSubmittedKeyword("");
                setSelectedCategoryId(null);
                setActiveTab("ALL");
                setCurrentPage(0);
                setLoading(true);
              }}
            />
          </div>
        )}

        {!loading && !error && displayedMovies.length > 0 && (
          <div className="space-y-8">
            <div className="flex items-center justify-between text-xs text-[#8e8a84]">
              <span>
                Hiển thị <strong className="text-white font-semibold">{displayedMovies.length}</strong> phim
                {totalElements > displayedMovies.length && ` (trong tổng số ${totalElements} phim)`}
              </span>
              <span>
                Trang {currentPage + 1} / {totalPages}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:gap-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {displayedMovies.map((movie) => (
                <ClientMovieCard
                  key={movie.id}
                  movie={movie}
                  onWatchTrailer={handleOpenTrailer}
                />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 pt-10 pb-4">
                <button
                  type="button"
                  onClick={() => {
                    setCurrentPage((p) => Math.max(0, p - 1));
                    setLoading(true);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  disabled={currentPage === 0}
                  className="px-4 py-2 rounded-lg text-sm font-medium transition-all border border-[#302c26] bg-[#1e1c18] text-[#b8b3ab] hover:border-[#ff7218] hover:text-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  Trước
                </button>

                {Array.from({ length: totalPages }).map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setCurrentPage(idx);
                      setLoading(true);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className={`h-9 w-9 rounded-lg text-sm transition-all cursor-pointer ${
                      currentPage === idx
                        ? "bg-[#ff7218] text-white font-bold border border-[#ff7218] shadow-sm"
                        : "border border-[#302c26] bg-[#1e1c18] text-[#b8b3ab] hover:border-[#ff7218] hover:text-white"
                    }`}
                  >
                    {idx + 1}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => {
                    setCurrentPage((p) => Math.min(totalPages - 1, p + 1));
                    setLoading(true);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  disabled={currentPage >= totalPages - 1}
                  className="px-4 py-2 rounded-lg text-sm font-medium transition-all border border-[#302c26] bg-[#1e1c18] text-[#b8b3ab] hover:border-[#ff7218] hover:text-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  Sau
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {trailerData && (
        <TrailerModal
          open
          trailerUrl={trailerData.url}
          title={trailerData.title}
          onClose={() => setTrailerData(null)}
        />
      )}
    </div>
  );
}
