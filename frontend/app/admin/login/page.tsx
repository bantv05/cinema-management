import type { Metadata } from "next";
import AdminLogin, { type LoginNotice } from "@/app/modules/admin/pages/Login/AdminLogin";
import { getSafeAdminRedirect } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Đăng nhập quản trị - Cinema Booking" };

const NOTICES: readonly LoginNotice[] = ["forbidden", "session", "unavailable"];

function toNotice(value: string | string[] | undefined): LoginNotice | null {
  return NOTICES.find((notice) => notice === value) ?? null;
}

export default async function Page({ searchParams }: PageProps<"/admin/login">) {
  const { next, error } = await searchParams;
  const nextPath = getSafeAdminRedirect(typeof next === "string" ? next : undefined);

  return <AdminLogin nextPath={nextPath} notice={toNotice(error)} />;
}
