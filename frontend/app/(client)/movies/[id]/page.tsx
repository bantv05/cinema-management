import type { Metadata } from "next";
import MovieDetailPage from "@/app/modules/client/pages/movies/MovieDetailPage";

export const metadata: Metadata = {
  title: "Chi Tiết Phim | Cinemê",
  description: "Xem chi tiết phim, thông tin đạo diễn, diễn viên, trailer và đặt vé nhanh chóng tại rạp Cinemê.",
};

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function Page({ params }: PageProps) {
  const { id } = await params;
  return <MovieDetailPage movieId={id} />;
}
