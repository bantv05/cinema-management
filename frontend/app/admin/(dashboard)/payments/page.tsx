import type { Metadata } from "next";
import AdminPlaceholder from "@/app/modules/admin/components/AdminPlaceholder";

export const metadata: Metadata = { title: "Thanh toán" };

export default function Page() {
  return <AdminPlaceholder title="Thanh toán" description="Theo dõi giao dịch thanh toán (VNPay, tiền mặt)." />;
}
