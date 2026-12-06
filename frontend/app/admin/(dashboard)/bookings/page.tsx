import type { Metadata } from "next";
import BookingManagement from "@/app/modules/admin/pages/Booking/BookingManagement";

export const metadata: Metadata = {
  title: "Quản lý Đơn đặt vé | Cinema Booking Admin",
  description: "Theo dõi danh sách đơn đặt vé, thông tin khách hàng, rạp, suất chiếu và trạng thái giao dịch.",
};

export default function BookingsPage() {
  return <BookingManagement />;
}
