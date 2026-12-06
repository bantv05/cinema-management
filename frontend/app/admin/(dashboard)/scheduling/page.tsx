import type { Metadata } from "next";
import AdminPlaceholder from "@/app/modules/admin/components/AdminPlaceholder";

export const metadata: Metadata = { title: "Xếp lịch tự động" };

export default function Page() {
  return <AdminPlaceholder title="Xếp lịch tự động" description="Cấu hình khung giờ vàng và sinh lịch chiếu tự động." />;
}
