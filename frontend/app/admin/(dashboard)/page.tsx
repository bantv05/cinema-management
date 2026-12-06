import type { Metadata } from "next";
import AdminDashboard from "@/app/modules/admin/pages/Dashboard/AdminDashboard";

export const metadata: Metadata = { title: "Dashboard" };

export default function Page() {
  return <AdminDashboard />;
}
