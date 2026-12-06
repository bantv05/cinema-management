import type { Metadata } from "next";
import UserManagement from "@/app/modules/admin/pages/User/UserManagement";

export const metadata: Metadata = {
  title: "Quản lý Người dùng | Cinema Booking Admin",
  description: "Quản lý danh sách người dùng, vai trò, quyền truy cập và trạng thái hoạt động.",
};

export default function UsersPage() {
  return <UserManagement />;
}
