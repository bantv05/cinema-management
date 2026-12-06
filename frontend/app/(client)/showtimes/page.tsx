import { Suspense } from "react";
import type { Metadata } from "next";
import ShowtimesPage from "@/app/modules/client/pages/showtimes/ShowtimesPage";
import Loading from "@/app/modules/client/components/Loading";

export const metadata: Metadata = {
  title: "Lịch Chiếu Phim & Đặt Vé | Cinemê",
  description: "Tra cứu lịch chiếu phim tại các rạp Cinemê trên toàn quốc, chọn suất chiếu và đặt vé nhanh chóng.",
};

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#181613] flex items-center justify-center">
          <Loading text="Đang tải lịch chiếu phim..." size="lg" />
        </div>
      }
    >
      <ShowtimesPage />
    </Suspense>
  );
}
