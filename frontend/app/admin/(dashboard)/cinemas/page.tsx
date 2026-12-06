import type { Metadata } from "next";
import CinemaManagement from "@/app/modules/admin/pages/Cinema/CinemaManagement";

export const metadata: Metadata = {
  title: "Quản lý Rạp chiếu | Cinema Booking Admin",
  description: "Quản lý danh sách các cụm rạp chiếu phim, địa chỉ, hotline và trạng thái hoạt động.",
};

export default function CinemasPage() {
  return <CinemaManagement />;
}
