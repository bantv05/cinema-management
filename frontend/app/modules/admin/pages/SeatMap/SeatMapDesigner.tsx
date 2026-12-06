"use client";

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Skeleton from "@mui/material/Skeleton";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getErrorMessage } from "@/lib/apiClient";
import { roomApiService, type Room } from "@/services/roomApi";
import { isMissingEndpoint, seatMapApiService } from "@/services/seatMapApi";
import { seatTypeApiService, type SeatType } from "@/services/seatTypeApi";
import SeatMapEditor from "./components/SeatMapEditor";
import { fromSeatMap, type GridCells } from "./seatMapModel";

export interface DesignerData {
  room: Room;
  seatTypes: SeatType[];
  rows: number;
  columns: number;
  cells: GridCells;
  seatMapApiMissing: boolean;
}

type LoadState = { key: string; data: DesignerData | null; error: string | null };

export default function SeatMapDesigner({ roomId }: { roomId: number }) {
  const [reloadCount, setReloadCount] = useState(0);
  const loadKey = `${roomId}|${reloadCount}`;
  const [state, setState] = useState<LoadState>({ key: "", data: null, error: null });
  const loading = state.key !== loadKey;

  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const [room, seatTypes] = await Promise.all([roomApiService.getById(roomId), seatTypeApiService.getAll()]);
        let data: DesignerData = {
          room, seatTypes, rows: room.totalRows, columns: room.totalColumns, cells: {}, seatMapApiMissing: false,
        };
        try {
          const map = await seatMapApiService.get(roomId);
          data = { ...data, rows: map.totalRows, columns: map.totalColumns, cells: fromSeatMap(map, seatTypes) };
        } catch (error) {
          if (!isMissingEndpoint(error)) throw error;
          data = { ...data, seatMapApiMissing: true };
        }
        if (!ignore) setState({ key: loadKey, data, error: null });
      } catch (error) {
        if (!ignore) setState({ key: loadKey, data: null, error: getErrorMessage(error, "Không thể tải sơ đồ ghế") });
      }
    })();
    return () => { ignore = true; };
  }, [roomId, loadKey]);

  const back = (
    <Button component={Link} href="/admin/rooms" size="small" startIcon={<ArrowLeft className="h-4 w-4" />}>
      Danh sách phòng
    </Button>
  );

  if (loading) {
    return (
      <div className="space-y-4 p-4 sm:p-6">
        {back}
        <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
          <Skeleton variant="rounded" height={520} />
          <Skeleton variant="rounded" height={520} />
        </div>
      </div>
    );
  }

  if (!state.data) {
    return (
      <div className="space-y-4 p-4 sm:p-6">
        {back}
        <Alert severity="error"
          action={<Button color="inherit" size="small" onClick={() => setReloadCount((n) => n + 1)}>Thử lại</Button>}>
          {state.error}
        </Alert>
      </div>
    );
  }

  return <SeatMapEditor key={state.key} initial={state.data} backButton={back} />;
}
