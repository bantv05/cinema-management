import type { Metadata } from "next";
import ShowtimeManagement from "@/app/modules/admin/pages/Showtime/ShowtimeManagement";

export const metadata: Metadata = { title: "Suất chiếu" };

export default function Page() {
  return <ShowtimeManagement />;
}
