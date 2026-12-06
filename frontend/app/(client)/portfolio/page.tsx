import type { Metadata } from "next";
import PortfolioPage from "@/app/modules/client/pages/portfolio/PortfolioPage";

export const metadata: Metadata = {
  title: "Hồ sơ & Vé đã đặt | Cinemê",
  description: "Xem thông tin tài khoản, lịch sử đặt vé, trạng thái thanh toán và mã QR vào phòng chiếu tại Cinemê.",
};

export default function PortfolioRoutePage() {
  return <PortfolioPage />;
}
