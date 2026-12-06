import type { Metadata } from "next";
import AdminPlaceholder from "@/app/modules/admin/components/AdminPlaceholder";

export const metadata: Metadata = { title: "Doanh thu & báo cáo" };

export default function Page() {
  return <AdminPlaceholder title="Doanh thu & báo cáo" description="Thống kê doanh thu, số vé bán theo phim, rạp và khoảng thời gian." />;
}
