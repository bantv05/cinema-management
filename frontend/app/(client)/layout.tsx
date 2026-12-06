import type { Metadata } from "next";
import type { ReactNode } from "react";
import ClientLayout from "@/app/modules/client/layout/ClientLayout";

export const metadata: Metadata = {
  title: {
    template: "%s | Cinemê - Đặt Vé Xem Phim",
    default: "Cinemê - Hệ Thống Đặt Vé Xem Phim Trực Tuyến",
  },
  description: "Trải nghiệm điện ảnh đỉnh cao, đặt vé xem phim nhanh chóng và tiện lợi tại Cinemê.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <ClientLayout>{children}</ClientLayout>;
}
