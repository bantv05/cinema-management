"use client";

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import { Save } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/apiClient";
import { isMissingEndpoint, seatMapApiService } from "@/services/seatMapApi";
import type { DesignerData } from "../SeatMapDesigner";
import { countCells, fillAll, fromSeatMap, toSeatMapRequest, toolFor, trimCells, type GridCells, type Tool } from "../seatMapModel";
import SeatGridCanvas from "./SeatGridCanvas";
import SeatMapToolbar from "./SeatMapToolbar";

const MISSING_SAVE_API =
  "Backend chưa có API lưu sơ đồ ghế (PUT /rooms/{id}/seat-map). Bố cục chưa được lưu, đừng rời trang nếu muốn giữ lại.";

export default function SeatMapEditor({ initial, backButton }: { initial: DesignerData; backButton: ReactNode }) {
  const { room, seatTypes } = initial;
  const [rows, setRows] = useState(initial.rows);
  const [columns, setColumns] = useState(initial.columns);
  const [cells, setCells] = useState<GridCells>(initial.cells);
  const [tool, setTool] = useState<Tool>(seatTypes[0] ? toolFor(seatTypes[0]) : { kind: "aisle" });
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const stats = useMemo(() => countCells(cells), [cells]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const edit = (updater: (prev: GridCells) => GridCells) => {
    setCells((prev) => {
      const next = updater(prev);
      if (next !== prev) setDirty(true);
      return next;
    });
  };

  const handleResize = (nextRows: number, nextCols: number) => {
    const trimmed = trimCells(cells, nextRows, nextCols);
    const lost = Object.keys(cells).length - Object.keys(trimmed).length;
    if (lost > 0 && !window.confirm(`Thu nhỏ lưới sẽ xóa ${lost} ô đang có ghế/lối đi. Tiếp tục?`)) return;
    setRows(nextRows);
    setColumns(nextCols);
    setCells(trimmed);
    setDirty(true);
  };

  const handleFillAll = () => {
    if (tool.kind === "erase") return;
    if (Object.keys(cells).length > 0 && !window.confirm("Phủ kín sẽ thay toàn bộ sơ đồ hiện tại. Tiếp tục?")) return;
    edit(() => fillAll(tool, rows, columns));
  };

  const handleClearAll = () => {
    if (Object.keys(cells).length > 0 && window.confirm("Xóa toàn bộ ghế và lối đi trên lưới?")) edit(() => ({}));
  };

  const handleSave = async () => {
    if (stats.seats === 0) {
      setSaveError("Sơ đồ phải có ít nhất 1 ghế.");
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      const saved = await seatMapApiService.save(room.id, toSeatMapRequest(cells, rows, columns));
      setRows(saved.totalRows);
      setColumns(saved.totalColumns);
      setCells(fromSeatMap(saved, seatTypes));
      setDirty(false);
      toast.success(`Đã lưu sơ đồ ghế phòng ${room.name}`);
    } catch (error) {
      setSaveError(isMissingEndpoint(error) ? MISSING_SAVE_API : getErrorMessage(error, "Không thể lưu sơ đồ ghế"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {backButton}
          <div>
            <h2 className="text-xl font-semibold text-slate-900">Sơ đồ ghế: {room.name}</h2>
            <p className="text-sm text-slate-500">{room.cinemaName} · {rows} hàng × {columns} cột</p>
          </div>
          {dirty && <Chip size="small" color="warning" label="Chưa lưu" />}
        </div>
        <Button variant="contained" onClick={handleSave} disabled={saving || !dirty}
          startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <Save className="h-4 w-4" />}>
          {saving ? "Đang lưu..." : "Lưu bố cục"}
        </Button>
      </div>

      {initial.seatMapApiMissing && (
        <Alert severity="warning">
          Backend chưa có API đọc sơ đồ ghế (<code>GET /rooms/{room.id}/seat-map</code>), đang mở lưới trống theo kích thước
          phòng. Ghế đã có trong DB (nếu có) không hiển thị ở đây.
        </Alert>
      )}
      {seatTypes.length === 0 && (
        <Alert severity="info">Chưa có loại ghế nào (GET /seat-types trả rỗng). Chỉ vẽ được lối đi.</Alert>
      )}
      {saveError && <Alert severity="error" onClose={() => setSaveError(null)}>{saveError}</Alert>}

      <div className="grid items-start gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
        <SeatMapToolbar rows={rows} columns={columns} tool={tool} seatTypes={seatTypes} stats={stats} disabled={saving}
          onResize={handleResize} onToolChange={setTool} onFillAll={handleFillAll} onClearAll={handleClearAll} />
        <SeatGridCanvas rows={rows} columns={columns} cells={cells} tool={tool} seatTypes={seatTypes}
          disabled={saving} onChange={edit} />
      </div>
    </div>
  );
}
