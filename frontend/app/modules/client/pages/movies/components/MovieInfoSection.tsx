"use client";

import { useEffect, useState, useMemo } from "react";
import {
  Info,
  Users,
  Tag,
  Calendar,
  Clock,
  Globe,
  Shield,
  TrendingUp,
  MessageSquare,
  Star,
  MessageSquareDashed,
} from "lucide-react";
import { movieApiService, type Movie, type ReviewResponse } from "@/services/movieApi";
import { Skeleton } from "../../../components/Loading";

interface MovieInfoSectionProps {
  movie: Movie;
}

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "Chưa cập nhật";
  try {
    const parts = dateStr.split("T")[0].split("-");
    if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
    return dateStr;
  } catch {
    return dateStr;
  }
}

function getInitials(name: string) {
  if (!name) return "U";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return (parts[0].slice(0, 1) + parts[parts.length - 1].slice(0, 1)).toUpperCase();
}

export default function MovieInfoSection({ movie }: MovieInfoSectionProps) {
  const [reviews, setReviews] = useState<ReviewResponse[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(true);

  useEffect(() => {
    let ignore = false;
    setLoadingReviews(true);

    movieApiService
      .getReviews(movie.id)
      .then((data) => {
        if (!ignore && Array.isArray(data)) {
          setReviews(data);
        }
      })
      .catch((err) => {
        console.warn("Không thể tải danh sách đánh giá từ backend:", err);
      })
      .finally(() => {
        if (!ignore) setLoadingReviews(false);
      });

    return () => {
      ignore = true;
    };
  }, [movie.id]);

  const { avgRating5, ratingPercent, totalReviews, hasRating } = useMemo(() => {
    const total = reviews.length;

    if (total > 0) {
      const sum = reviews.reduce((acc, r) => acc + (r.rating || 0), 0);
      const avg5 = sum / total;
      const percent = Math.min(100, Math.round((avg5 / 5) * 100));

      return {
        avgRating5: avg5.toFixed(1),
        ratingPercent: percent,
        totalReviews: total,
        hasRating: true,
      };
    }

    const backendAvg = Number(movie.averageRating || 0);
    if (backendAvg > 0) {
      return {
        avgRating5: backendAvg.toFixed(1),
        ratingPercent: Math.min(100, Math.round((backendAvg / 5) * 100)),
        totalReviews: 0,
        hasRating: true,
      };
    }

    return {
      avgRating5: "0.0",
      ratingPercent: 0,
      totalReviews: 0,
      hasRating: false,
    };
  }, [reviews, movie.averageRating]);

  return (
    <div className="space-y-10">
      <section className="rounded-2xl border border-[#2e2a24] bg-[#1a1814] p-6 sm:p-8 space-y-8 shadow-xl">
        <div className="text-center space-y-2 border-b border-[#2e2a24] pb-6">
          <div className="flex items-center justify-center gap-2 text-[#ff7218]">
            <TrendingUp className="h-5 w-5" />
            <h2 className="text-xl sm:text-2xl font-black text-white uppercase tracking-wider">
              ĐÁNH GIÁ & BÌNH LUẬN
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#8e8a84]">
            Phản hồi và cảm nhận thực tế từ khán giả đã xem phim tại Cinemê
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-8 py-2">
          <div className="text-center">
            {hasRating ? (
              <>
                <div className="text-4xl sm:text-5xl font-black text-white">
                  {avgRating5}
                  <span className="text-xl font-normal text-[#8e8a84]">/5</span>
                </div>
                <div className="flex items-center justify-center gap-1 mt-1.5 text-amber-400">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-4 w-4 ${
                        i < Math.round(Number(avgRating5))
                          ? "fill-amber-400 text-amber-400"
                          : "text-zinc-600"
                      }`}
                    />
                  ))}
                </div>
                <div className="text-xs text-[#8e8a84] mt-1.5">
                  {totalReviews > 0
                    ? `Đánh giá từ ${totalReviews} khán giả`
                    : "Điểm xếp hạng tổng hợp"}
                </div>
              </>
            ) : (
              <>
                <div className="text-2xl sm:text-3xl font-bold text-[#8e8a84]">
                  Chưa có đánh giá
                </div>
                <div className="flex items-center justify-center gap-1 mt-2 text-zinc-600">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 text-zinc-700" />
                  ))}
                </div>
                <div className="text-xs text-[#8e8a84] mt-1.5">
                  Phim chưa có lượt xếp hạng nào
                </div>
              </>
            )}
          </div>

          <div className="h-12 w-px bg-[#2e2a24] hidden sm:block" />

          <div className="w-full sm:w-72 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-[#b8b3ab]">Mức độ hài lòng</span>
              <span className="text-[#ff7218] font-bold">{ratingPercent}%</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-[#24221e] overflow-hidden border border-[#302c26]">
              <div
                className="h-full bg-gradient-to-r from-[#ea580c] to-[#ff7218] rounded-full transition-all duration-700"
                style={{ width: `${ratingPercent}%` }}
              />
            </div>
            <p className="text-[11px] text-[#8e8a84] text-center sm:text-left">
              {totalReviews > 0
                ? `Tổng hợp từ ${totalReviews} lượt đánh giá thực tế`
                : hasRating
                ? `Đạt ${ratingPercent}% sự hài lòng của người xem`
                : "Chưa ghi nhận đánh giá từ hệ thống"}
            </p>
          </div>
        </div>

        <div className="space-y-4 pt-4">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm sm:text-base font-bold text-white">
              <MessageSquare className="h-4 w-4 text-[#ff7218]" />
              <span>Bình luận của khán giả ({totalReviews})</span>
            </h3>
          </div>

          {loadingReviews ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="rounded-xl border border-[#2e2a24] bg-[#22201c] p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-8 w-8 rounded-full" />
                    <div className="space-y-1 flex-1">
                      <Skeleton className="h-3.5 w-24" />
                      <Skeleton className="h-3 w-16" />
                    </div>
                  </div>
                  <Skeleton className="h-12 w-full" />
                </div>
              ))}
            </div>
          ) : reviews.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="flex flex-col justify-between rounded-xl border border-[#2e2a24] bg-[#22201c] p-4.5 space-y-3 transition hover:border-[#ff7218]/50 shadow-sm"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2.5">
                        {rev.userAvatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={rev.userAvatarUrl}
                            alt={rev.userFullName}
                            className="h-8 w-8 rounded-full object-cover border border-white/10"
                          />
                        ) : (
                          <div className="h-8 w-8 rounded-full bg-[#36322b] flex items-center justify-center text-xs font-bold text-white">
                            {getInitials(rev.userFullName)}
                          </div>
                        )}
                        <div>
                          <div className="text-xs font-bold text-white line-clamp-1">
                            {rev.userFullName || "Khán giả"}
                          </div>
                          <div className="text-[10px] text-[#8e8a84]">
                            {formatDate(rev.createdAt)}
                          </div>
                        </div>
                      </div>
                      <span className="flex items-center gap-1 rounded bg-[#ff7218]/15 border border-[#ff7218]/30 px-2 py-0.5 text-[11px] font-bold text-[#ff7218]">
                        <span>{rev.rating}/5</span>
                        <Star className="h-3 w-3 fill-[#ff7218]" />
                      </span>
                    </div>
                    <p className="text-xs text-[#d4cfc7] leading-relaxed line-clamp-3">
                      &ldquo;{rev.comment}&rdquo;
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[#2e2a24] bg-[#22201c] py-10 px-4 text-center space-y-2">
              <MessageSquareDashed className="h-8 w-8 text-[#8e8a84] mx-auto mb-1" />
              <p className="text-sm font-semibold text-white">
                Chưa có bình luận nào cho bộ phim này
              </p>
              <p className="text-xs text-[#8e8a84] max-w-md mx-auto">
                Hãy đặt vé xem phim để trở thành người đầu tiên trải nghiệm và chia sẻ cảm nhận!
              </p>
            </div>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-xl border border-[#2e2a24] bg-[#1a1814] p-6 sm:p-7 space-y-4 shadow-lg">
            <h2 className="flex items-center gap-2 text-base font-bold text-white uppercase tracking-wider">
              <Info className="h-4 w-4 text-[#ff7218]" />
              <span>Chi tiết nội dung phim</span>
            </h2>
            <div className="text-xs sm:text-sm leading-relaxed text-[#d4cfc7] whitespace-pre-line">
              {movie.description ||
                "Nội dung tóm tắt của bộ phim đang được ban biên tập Cinemê cập nhật. Quý khán giả vui lòng theo dõi thêm trên hệ thống."}
            </div>
          </div>

          <div className="rounded-xl border border-[#2e2a24] bg-[#1a1814] p-6 sm:p-7 space-y-4 shadow-lg">
            <h2 className="flex items-center gap-2 text-base font-bold text-white uppercase tracking-wider">
              <Users className="h-4 w-4 text-[#ff7218]" />
              <span>Diễn viên & Đội ngũ sản xuất</span>
            </h2>

            <div className="space-y-3 text-xs sm:text-sm">
              <div>
                <span className="text-xs font-semibold text-[#8e8a84]">Đạo diễn:</span>
                <p className="mt-0.5 font-bold text-white">
                  {movie.director || "Đang cập nhật"}
                </p>
              </div>

              <div className="pt-2 border-t border-[#2e2a24]">
                <span className="text-xs font-semibold text-[#8e8a84]">Diễn viên:</span>
                <p className="mt-0.5 text-[#d4cfc7] leading-relaxed">
                  {movie.castList || "Đang cập nhật danh sách diễn viên"}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-xl border border-[#2e2a24] bg-[#1a1814] p-6 space-y-4 shadow-lg text-xs">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider border-b border-[#2e2a24] pb-3">
              Thông tin chi tiết
            </h3>

            <div className="space-y-3.5 text-[#b8b3ab]">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[#ff7218]" />
                  <span>Khởi chiếu:</span>
                </span>
                <strong className="text-white">{formatDate(movie.releaseDate)}</strong>
              </div>

              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-[#ff7218]" />
                  <span>Thời lượng:</span>
                </span>
                <strong className="text-white">{movie.durationMinutes} phút</strong>
              </div>

              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5 text-[#ff7218]" />
                  <span>Ngôn ngữ:</span>
                </span>
                <strong className="text-white">{movie.language || "Tiếng Việt"}</strong>
              </div>

              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Shield className="h-3.5 w-3.5 text-[#ff7218]" />
                  <span>Phân loại:</span>
                </span>
                <span className="rounded bg-[#ea580c] px-2 py-0.5 text-[11px] font-bold text-white">
                  {movie.ageRating || "P"}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Tag className="h-3.5 w-3.5 text-[#ff7218]" />
                  <span>Định dạng:</span>
                </span>
                <strong className="text-white">2D Digital</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
