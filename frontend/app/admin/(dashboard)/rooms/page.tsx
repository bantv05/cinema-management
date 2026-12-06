import type { Metadata } from "next";
import RoomManagement from "@/app/modules/admin/pages/Room/RoomManagement";

export const metadata: Metadata = { title: "Phòng chiếu" };

export default function Page() {
  return <RoomManagement />;
}
