import type { Metadata } from "next";
import AdminPlaceholder from "@/app/modules/admin/components/AdminPlaceholder";

export const metadata: Metadata = { title: "Vai trò & quyền" };

export default function Page() {
  return <AdminPlaceholder title="Vai trò & quyền" description="Phân quyền ADMIN, STAFF, CUSTOMER cho các chức năng quản trị." />;
}
