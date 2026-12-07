import type { Metadata } from "next";
import PaymentPage from "@/app/modules/client/pages/payment/PaymentPage";

export const metadata: Metadata = {
  title: "Thanh Toán Đặt Vé | Cinemê",
  description: "Xác nhận và thanh toán vé xem phim trực tuyến qua VNPAY hoặc chuyển khoản ngân hàng.",
};

interface PageProps {
  params: Promise<{ bookingId: string }>;
}

export default async function Page({ params }: PageProps) {
  const { bookingId } = await params;
  return <PaymentPage bookingId={bookingId} />;
}
