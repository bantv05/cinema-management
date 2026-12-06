import type { Metadata } from "next";
import SeatSelectionPage from "@/app/modules/client/pages/booking/SeatSelectionPage";

export const metadata: Metadata = {
  title: "Chọn Ghế Ngồi | Cinemê",
  description: "Chọn vị trí ghế ngồi xem phim, ghế đôi Sweetbox và ghế VIP trực quan tại rạp Cinemê.",
};

interface BookingPageProps {
  params: Promise<{ showtimeId: string }>;
}

export default async function Page({ params }: BookingPageProps) {
  const { showtimeId } = await params;
  return <SeatSelectionPage showtimeId={showtimeId} />;
}
