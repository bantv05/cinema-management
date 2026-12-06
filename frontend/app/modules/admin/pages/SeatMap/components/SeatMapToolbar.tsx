"use client";

import Button from "@mui/material/Button";
import Slider from "@mui/material/Slider";
import { Columns3, Eraser, Footprints, PaintBucket, Rows3, Trash2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { ROOM_LIMITS } from "@/services/roomApi";
import type { SeatType } from "@/services/seatTypeApi";
import { isCoupleType, toolFor, type Tool } from "../seatMapModel";

interface SeatMapToolbarProps {
  rows: number;
  columns: number;
  tool: Tool;
  seatTypes: SeatType[];
  stats: { seats: number; aisles: number; bySeatType: Record<number, number> };
  disabled: boolean;
  onResize: (rows: number, columns: number) => void;
  onToolChange: (tool: Tool) => void;
  onFillAll: () => void;
  onClearAll: () => void;
}

const SECTION_TITLE = "mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400";

export default function SeatMapToolbar(props: SeatMapToolbarProps) {
  const { rows, columns, tool, seatTypes, stats, disabled, onResize, onToolChange, onFillAll, onClearAll } = props;

  return (
    <aside className="space-y-5 rounded-xl border border-slate-200 bg-white p-4">
      <section>
        <h3 className={SECTION_TITLE}>Kích thước</h3>
        <div className="space-y-4">
          <SizeSlider label="Số hàng" icon={<Rows3 className="h-4 w-4" />} value={rows} max={ROOM_LIMITS.maxRows}
            disabled={disabled} format={(v) => `${v} (A-${String.fromCharCode(64 + v)})`}
            onCommit={(v) => onResize(v, columns)} />
          <SizeSlider label="Số cột" icon={<Columns3 className="h-4 w-4" />} value={columns} max={ROOM_LIMITS.maxColumns}
            disabled={disabled} format={(v) => String(v)}
            onCommit={(v) => onResize(rows, v)} />
        </div>
      </section>

      <section>
        <h3 className={SECTION_TITLE}>Công cụ</h3>
        <div className="space-y-1.5">
          {seatTypes.map((t) => {
            const color = t.colorCode || "#6366f1";
            const couple = isCoupleType(t);
            return (
              <ToolButton key={t.id} active={tool.kind === "seat" && tool.seatTypeId === t.id} disabled={disabled}
                onClick={() => onToolChange(toolFor(t))}
                icon={couple
                  ? <span className="h-3.5 w-7 rounded-t-md" style={{ backgroundColor: color }} />
                  : <span className="h-3.5 w-3.5 rounded-t-md" style={{ backgroundColor: color }} />}
                label={t.name} hint={couple ? `2 ô · ×${t.priceMultiplier}` : `×${t.priceMultiplier}`} />
            );
          })}
          <ToolButton active={tool.kind === "aisle"} disabled={disabled} onClick={() => onToolChange({ kind: "aisle" })}
            icon={<Footprints className="h-4 w-4 text-slate-500" />} label="Lối đi" />
          <ToolButton active={tool.kind === "erase"} disabled={disabled} onClick={() => onToolChange({ kind: "erase" })}
            icon={<Eraser className="h-4 w-4 text-slate-500" />} label="Tẩy (ô trống)" />
        </div>
        <p className="mt-2 text-xs leading-relaxed text-slate-400">
          Bấm hoặc giữ chuột kéo để vẽ. Bấm lại ô cùng loại để xóa.
        </p>
      </section>

      <section className="space-y-2">
        <h3 className={SECTION_TITLE}>Thao tác nhanh</h3>
        <Button fullWidth variant="outlined" size="small" disabled={disabled || tool.kind === "erase"}
          startIcon={<PaintBucket className="h-4 w-4" />} onClick={onFillAll}>
          Phủ kín bằng công cụ đang chọn
        </Button>
        <Button fullWidth variant="outlined" size="small" color="error" disabled={disabled}
          startIcon={<Trash2 className="h-4 w-4" />} onClick={onClearAll}>
          Xóa toàn bộ
        </Button>
      </section>

      <section>
        <h3 className={SECTION_TITLE}>Thống kê</h3>
        <dl className="space-y-1 text-sm">
          {seatTypes.map((t) => (
            <div key={t.id} className="flex justify-between">
              <dt className="text-slate-500">{t.name}</dt>
              <dd className="font-medium text-slate-800">{stats.bySeatType[t.id] ?? 0}</dd>
            </div>
          ))}
          <div className="flex justify-between">
            <dt className="text-slate-500">Lối đi</dt>
            <dd className="font-medium text-slate-800">{stats.aisles}</dd>
          </div>
          <div className="flex justify-between border-t border-slate-100 pt-1">
            <dt className="font-medium text-slate-700">Tổng ghế (ghế đôi = 1)</dt>
            <dd className="font-semibold text-indigo-600">{stats.seats}</dd>
          </div>
        </dl>
      </section>
    </aside>
  );
}

function ToolButton({ active, disabled, onClick, icon, label, hint }: {
  active: boolean; disabled: boolean; onClick: () => void; icon: ReactNode; label: string; hint?: string;
}) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-pressed={active}
      className={`flex w-full items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-sm transition-colors disabled:opacity-50 ${
        active ? "border-indigo-500 bg-indigo-50 text-indigo-700" : "border-slate-200 text-slate-700 hover:bg-slate-50"
      }`}>
      <span className="flex h-5 w-8 items-center justify-center">{icon}</span>
      <span className="flex-1">{label}</span>
      {hint && <span className="text-xs text-slate-400">{hint}</span>}
    </button>
  );
}

function SizeSlider({ label, icon, value, max, disabled, format, onCommit }: {
  label: string; icon: ReactNode; value: number; max: number; disabled: boolean;
  format: (value: number) => string; onCommit: (value: number) => void;
}) {
  const [draft, setDraft] = useState<number | null>(null);
  const shown = draft ?? value;

  return (
    <div className="rounded-lg bg-slate-50 px-3 pb-1 pt-2.5">
      <div className="flex items-center justify-between text-sm">
        <span className="flex items-center gap-1.5 font-medium text-slate-700">
          <span className="text-indigo-500">{icon}</span>
          {label}
        </span>
        <span className="rounded-md bg-indigo-600 px-2 py-0.5 text-xs font-semibold tabular-nums text-white">
          {format(shown)}
        </span>
      </div>
      <Slider
        value={shown}
        min={1}
        max={max}
        step={1}
        disabled={disabled}
        aria-label={label}
        valueLabelDisplay="auto"
        marks={[{ value: 1, label: "1" }, { value: max, label: String(max) }]}
        onChange={(_, v) => setDraft(v as number)}
        onChangeCommitted={(_, v) => {
          setDraft(null);
          if (v !== value) onCommit(v as number);
        }}
        sx={{
          mt: 0.5,
          height: 6,
          "& .MuiSlider-track": { border: "none", background: "linear-gradient(90deg,#6366f1,#8b5cf6)" },
          "& .MuiSlider-rail": { bgcolor: "#e2e8f0", opacity: 1 },
          "& .MuiSlider-thumb": {
            width: 18, height: 18, bgcolor: "#fff", border: "3px solid #6366f1",
            "&:hover, &.Mui-focusVisible": { boxShadow: "0 0 0 6px rgba(99,102,241,0.16)" },
          },
          "& .MuiSlider-valueLabel": { bgcolor: "#4f46e5", borderRadius: 1.5, fontSize: 12 },
          "& .MuiSlider-markLabel": { fontSize: 11, color: "#94a3b8" },
          "& .MuiSlider-mark": { display: "none" },
        }}
      />
    </div>
  );
}
