import type { Metadata } from "next";
import CinemasPage from "@/app/modules/client/pages/cinemas/CinemasPage";

export const metadata: Metadata = {
  title: "Danh Sách Rạp & Bản Đồ Vị Trí | Cinemê",
  description: "Khám phá danh sách các cụm rạp Cinemê và xem vị trí trực quan trên bản đồ tương tác.",
};

export default function TheaterPage() {
  return <CinemasPage />;
}
