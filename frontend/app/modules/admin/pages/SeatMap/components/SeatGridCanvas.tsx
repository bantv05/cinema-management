"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";
import type { SeatType } from "@/services/seatTypeApi";
import {
  applyTool, canPlace, cellKey, paintLine, rowLabel, sameCell, type Cell, type GridCells, type Tool,
} from "../seatMapModel";

interface SeatGridCanvasProps {
  rows: number;
  columns: number;
  cells: GridCells;
  tool: Tool;
  seatTypes: SeatType[];
  disabled: boolean;
  onChange: (updater: (prev: GridCells) => GridCells) => void;
}

const FALLBACK_COLOR = "#6366f1";
const NEED_TWO_CELLS = "Ghế đôi cần 2 ô liền nhau, không đặt được ở cột cuối.";

export default function SeatGridCanvas({ rows, columns, cells, tool, seatTypes, disabled, onChange }: SeatGridCanvasProps) {
  const dragMode = useRef<"paint" | "erase" | null>(null);
  const colorById = new Map(seatTypes.map((t) => [t.id, t.colorCode || FALLBACK_COLOR]));
  const nameById = new Map(seatTypes.map((t) => [t.id, t.name]));

  useEffect(() => {
    const stop = () => { dragMode.current = null; };
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    return () => {
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
    };
  }, []);

  const startPaint = (key: string) => {
    if (disabled) return;
    const mode = sameCell(cells, key, tool) ? "erase" : "paint";
    if (mode === "paint" && !canPlace(key, tool, columns)) {
      toast.warning(NEED_TWO_CELLS);
      return;
    }
    dragMode.current = mode;
    onChange((prev) => applyTool(prev, key, tool, mode, columns));
  };

  const continuePaint = (key: string) => {
    const mode = dragMode.current;
    if (disabled || !mode) return;
    onChange((prev) => applyTool(prev, key, tool, mode, columns));
  };

  const handleLine = (line: { kind: "row"; row: number } | { kind: "col"; col: number }) => {
    if (disabled) return;
    if (paintLine(cells, line, tool, rows, columns) === null) {
      toast.warning(NEED_TWO_CELLS);
      return;
    }
    onChange((prev) => paintLine(prev, line, tool, rows, columns) ?? prev);
  };

  return (
    <div className="overflow-auto rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
      <div className="mx-auto w-max select-none">
        <div className="mx-auto mb-8 w-4/5 text-center">
          <div className="h-2 rounded-[50%] bg-gradient-to-r from-indigo-200 via-indigo-500 to-indigo-200 shadow-[0_6px_16px_rgba(99,102,241,0.35)]" />
          <p className="mt-2 text-xs font-medium uppercase tracking-[0.3em] text-slate-400">Màn hình</p>
        </div>

        <div
          className="grid touch-none gap-1"
          style={{ gridTemplateColumns: `1.75rem repeat(${columns}, 2rem) 1.75rem` }}
          onPointerLeave={() => { dragMode.current = null; }}
        >
          <span />
          {Array.from({ length: columns }, (_, c) => (
            <button key={c} type="button" onClick={() => handleLine({ kind: "col", col: c })} disabled={disabled}
              title={`Áp dụng cho cả cột ${c + 1}`}
              className="h-6 rounded text-[10px] text-slate-400 hover:bg-indigo-50 hover:text-indigo-600">
              {c + 1}
            </button>
          ))}
          <span />

          {Array.from({ length: rows }, (_, r) => (
            <RowCells key={r} row={r} columns={columns} cells={cells} disabled={disabled}
              colorById={colorById} nameById={nameById}
              onLabelClick={() => handleLine({ kind: "row", row: r })}
              onCellDown={startPaint} onCellEnter={continuePaint} />
          ))}
        </div>
      </div>
    </div>
  );
}

interface RowCellsProps {
  row: number;
  columns: number;
  cells: GridCells;
  disabled: boolean;
  colorById: Map<number, string>;
  nameById: Map<number, string>;
  onLabelClick: () => void;
  onCellDown: (key: string) => void;
  onCellEnter: (key: string) => void;
}

function RowCells({ row, columns, cells, disabled, colorById, nameById, onLabelClick, onCellDown, onCellEnter }: RowCellsProps) {
  const label = rowLabel(row);
  const labelButton = (
    <button type="button" onClick={onLabelClick} disabled={disabled} title={`Áp dụng cho cả hàng ${label}`}
      className="h-8 rounded text-xs font-semibold text-slate-400 hover:bg-indigo-50 hover:text-indigo-600">
      {label}
    </button>
  );

  return (
    <>
      {labelButton}
      {Array.from({ length: columns }, (_, c) => {
        const key = cellKey(row, c);
        const cell = cells[key];
        if (cell?.kind === "covered") return null;
        return (
          <SeatCellButton key={key} cell={cell} title={`${label}${c + 1}`} disabled={disabled}
            colorById={colorById} nameById={nameById}
            onDown={() => onCellDown(key)} onEnter={() => onCellEnter(key)} />
        );
      })}
      {labelButton}
    </>
  );
}

interface SeatCellButtonProps {
  cell: Cell | undefined;
  title: string;
  disabled: boolean;
  colorById: Map<number, string>;
  nameById: Map<number, string>;
  onDown: () => void;
  onEnter: () => void;
}

function handleDown(e: React.PointerEvent<HTMLButtonElement>, onDown: () => void) {
  if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  onDown();
}

function SeatCellButton({ cell, title, disabled, colorById, nameById, onDown, onEnter }: SeatCellButtonProps) {
  const base = "h-8 rounded-md text-[10px] font-medium transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500";
  const hover = disabled ? "" : "hover:scale-105";
  const events = { onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => handleDown(e, onDown), onPointerEnter: onEnter };

  if (!cell || cell.kind === "covered") {
    return (
      <button type="button" aria-label={`${title}: trống`} title={`${title} - trống`} disabled={disabled} {...events}
        className={`${base} ${hover} w-8 border border-dashed border-slate-200 bg-slate-50`} />
    );
  }
  if (cell.kind === "aisle") {
    return (
      <button type="button" aria-label={`${title}: lối đi`} title={`${title} - lối đi`} disabled={disabled} {...events}
        className={`${base} ${hover} w-8 bg-[repeating-linear-gradient(45deg,#e2e8f0_0,#e2e8f0_3px,#f8fafc_3px,#f8fafc_6px)]`} />
    );
  }

  const color = colorById.get(cell.seatTypeId) ?? FALLBACK_COLOR;
  const typeName = nameById.get(cell.seatTypeId) ?? `Loại #${cell.seatTypeId}`;

  if (cell.span === 2) {
    return (
      <button type="button" aria-label={`${title}: ${typeName} (2 chỗ)`} title={`${title} - ${typeName} (2 chỗ)`}
        disabled={disabled} {...events}
        className={`${base} ${hover} relative col-span-2 rounded-t-xl text-white shadow-md ring-2 ring-white/60 ring-inset`}
        style={{ backgroundColor: color }}>
        <span aria-hidden className="absolute inset-y-1.5 left-1/2 w-px -translate-x-1/2 bg-white/40" />
        <span className="relative font-semibold">{title}</span>
      </button>
    );
  }

  return (
    <button type="button" aria-label={`${title}: ${typeName}`} title={`${title} - ${typeName}`} disabled={disabled} {...events}
      className={`${base} ${hover} w-8 rounded-t-lg text-white shadow-sm`} style={{ backgroundColor: color }}>
      {title}
    </button>
  );
}
