import type { Metadata } from "next";
import CinemasPage from "@/app/modules/client/pages/cinemas/CinemasPage";

export const metadata: Metadata = {
  title: "Hệ Thống Cụm Rạp | Cinemê",
  description: "Danh sách các cụm rạp Cinemê trên toàn quốc, địa chỉ, hotline và xem các suất chiếu mới nhất.",
};

export default function Page() {
  return <CinemasPage />;
}
