import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SeatMapDesigner from "@/app/modules/admin/pages/SeatMap/SeatMapDesigner";

export const metadata: Metadata = { title: "Thiết kế sơ đồ ghế" };

export default async function Page({ params }: PageProps<"/admin/rooms/[roomId]/seat-map">) {
  const { roomId } = await params;
  const id = Number(roomId);
  if (!Number.isInteger(id) || id <= 0) notFound();

  return <SeatMapDesigner roomId={id} />;
}
