import type { Metadata } from "next";
import MoviesPage from "@/app/modules/client/pages/movies/MoviesPage";

export const metadata: Metadata = {
  title: "Danh Sách Phim | Cinemê",
  description: "Khám phá danh sách phim đang chiếu và sắp chiếu tại hệ thống rạp Cinemê với chất lượng đỉnh cao.",
};

export default function Page() {
  return <MoviesPage />;
}
