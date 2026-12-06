import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AdminShell from "@/app/modules/admin/layout/AdminShell";
import { getCurrentUser } from "@/lib/auth/serverSession";

export const metadata: Metadata = {
  title: { template: "%s | Admin - Cinema Booking", default: "Admin - Cinema Booking" },
};

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const result = await getCurrentUser();

  if (result.status === "unavailable") redirect("/admin/login?error=unavailable");
  if (result.status === "unauthenticated") redirect("/admin/login?error=session");
  if (result.user.role !== "ADMIN") redirect("/admin/login?error=forbidden");

  return <AdminShell user={result.user}>{children}</AdminShell>;
}
