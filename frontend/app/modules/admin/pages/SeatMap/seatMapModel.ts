import type { SeatCell, SeatMap, SeatMapRequest } from "@/services/seatMapApi";
import type { SeatType } from "@/services/seatTypeApi";

export type Cell =
  | { kind: "seat"; seatTypeId: number; span: 1 | 2 }
  | { kind: "aisle" }
  | { kind: "covered"; anchor: string };

export type GridCells = Record<string, Cell>;

export type Tool = { kind: "seat"; seatTypeId: number; span: 1 | 2 } | { kind: "aisle" } | { kind: "erase" };

export const cellKey = (row: number, col: number) => `${row}-${col}`;

const parseKey = (key: string) => key.split("-").map(Number) as [number, number];

export const rowLabel = (row: number) => String.fromCharCode(65 + row);

export function isCoupleType(type: SeatType): boolean {
  const name = type.name.replace(/[đĐ]/g, "d").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  return /\b(doi|couple|sweetbox)\b/.test(name);
}

export const toolFor = (type: SeatType): Tool => ({ kind: "seat", seatTypeId: type.id, span: isCoupleType(type) ? 2 : 1 });

function resolve(cells: GridCells, key: string): { key: string; cell: Cell } | undefined {
  const cell = cells[key];
  if (!cell) return undefined;
  if (cell.kind === "covered") {
    const anchor = cells[cell.anchor];
    return anchor ? { key: cell.anchor, cell: anchor } : undefined;
  }
  return { key, cell };
}

export function sameCell(cells: GridCells, key: string, tool: Tool): boolean {
  const target = resolve(cells, key)?.cell;
  if (!target || tool.kind === "erase") return false;
  if (tool.kind === "aisle") return target.kind === "aisle";
  return target.kind === "seat" && target.seatTypeId === tool.seatTypeId;
}

export function canPlace(key: string, tool: Tool, columns: number): boolean {
  return !(tool.kind === "seat" && tool.span === 2 && parseKey(key)[1] + 1 >= columns);
}

function clearAt(cells: GridCells, key: string) {
  const found = resolve(cells, key);
  if (!found) {
    delete cells[key];
    return;
  }
  if (found.cell.kind === "seat" && found.cell.span === 2) {
    const [r, c] = parseKey(found.key);
    delete cells[cellKey(r, c + 1)];
  }
  delete cells[found.key];
  delete cells[key];
}

export function applyTool(cells: GridCells, key: string, tool: Tool, mode: "paint" | "erase", columns: number): GridCells {
  if (mode === "erase" || tool.kind === "erase") {
    if (!cells[key]) return cells;
    const next = { ...cells };
    clearAt(next, key);
    return next;
  }
  if (tool.kind === "seat" && tool.span === 2) {
    if (sameCell(cells, key, tool) || !canPlace(key, tool, columns)) return cells;
    const [r, c] = parseKey(key);
    const partner = cellKey(r, c + 1);
    const next = { ...cells };
    clearAt(next, key);
    clearAt(next, partner);
    next[key] = { kind: "seat", seatTypeId: tool.seatTypeId, span: 2 };
    next[partner] = { kind: "covered", anchor: key };
    return next;
  }
  const next = { ...cells };
  clearAt(next, key);
  next[key] = tool.kind === "aisle" ? { kind: "aisle" } : { kind: "seat", seatTypeId: tool.seatTypeId, span: 1 };
  return next;
}

export function paintLine(
  cells: GridCells, line: { kind: "row"; row: number } | { kind: "col"; col: number },
  tool: Tool, rows: number, columns: number,
): GridCells | null {
  const couple = tool.kind === "seat" && tool.span === 2;
  let targets: string[];
  if (line.kind === "row") {
    targets = Array.from({ length: columns }, (_, c) => c)
      .filter((c) => !couple || (c % 2 === 0 && c + 1 < columns))
      .map((c) => cellKey(line.row, c));
  } else {
    targets = couple && line.col + 1 >= columns ? [] : Array.from({ length: rows }, (_, r) => cellKey(r, line.col));
  }
  if (targets.length === 0) return null;

  const allSame = tool.kind !== "erase" && targets.every((k) => sameCell(cells, k, tool));
  return targets.reduce((acc, k) => applyTool(acc, k, tool, allSame ? "erase" : "paint", columns), cells);
}

export function fillAll(tool: Tool, rows: number, columns: number): GridCells {
  let cells: GridCells = {};
  for (let r = 0; r < rows; r++) {
    cells = paintLine(cells, { kind: "row", row: r }, tool, rows, columns) ?? cells;
  }
  return cells;
}

export function trimCells(cells: GridCells, rows: number, cols: number): GridCells {
  const next: GridCells = {};
  for (const [key, cell] of Object.entries(cells)) {
    const [r, c] = parseKey(key);
    if (r >= rows || c >= cols) continue;
    if (cell.kind === "seat" && cell.span === 2 && c + 1 >= cols) continue;
    next[key] = cell;
  }
  for (const [key, cell] of Object.entries(next)) {
    if (cell.kind === "covered" && !next[cell.anchor]) delete next[key];
  }
  return next;
}

export function fromSeatMap(map: SeatMap, seatTypes: SeatType[]): GridCells {
  const coupleIds = new Set(seatTypes.filter(isCoupleType).map((t) => t.id));
  const cells: GridCells = {};
  const sorted = [...map.seats].sort((a, b) => a.seatRow.localeCompare(b.seatRow) || a.seatColumn - b.seatColumn);
  for (const seat of sorted) {
    const row = seat.seatRow.toUpperCase().charCodeAt(0) - 65;
    const col = seat.seatColumn - 1;
    const key = cellKey(row, col);
    if (row < 0 || row >= map.totalRows || col < 0 || col >= map.totalColumns || cells[key]) continue;
    if (seat.isAisle) {
      cells[key] = { kind: "aisle" };
    } else if (seat.seatTypeId !== null) {
      const partner = cellKey(row, col + 1);
      const isCouple = seat.seatSpan === 2 || coupleIds.has(seat.seatTypeId);
      if (isCouple) {
        if (col + 1 >= map.totalColumns || cells[partner]) continue;
        cells[key] = { kind: "seat", seatTypeId: seat.seatTypeId, span: 2 };
        cells[partner] = { kind: "covered", anchor: key };
      } else {
        cells[key] = { kind: "seat", seatTypeId: seat.seatTypeId, span: 1 };
      }
    }
  }
  return cells;
}

export function toSeatMapRequest(cells: GridCells, totalRows: number, totalColumns: number): SeatMapRequest {
  const seats: SeatCell[] = Object.entries(cells)
    .flatMap(([key, cell]) => (cell.kind === "covered" ? [] : [{ pos: parseKey(key), cell }]))
    .sort((a, b) => a.pos[0] - b.pos[0] || a.pos[1] - b.pos[1])
    .map(({ pos: [r, c], cell }) => ({
      seatRow: rowLabel(r),
      seatColumn: c + 1,
      seatSpan: cell.kind === "seat" ? cell.span : 1,
      seatTypeId: cell.kind === "seat" ? cell.seatTypeId : null,
      isAisle: cell.kind === "aisle",
    }));
  return { totalRows, totalColumns, seats };
}

export function countCells(cells: GridCells) {
  const bySeatType: Record<number, number> = {};
  let aisles = 0;
  for (const cell of Object.values(cells)) {
    if (cell.kind === "aisle") aisles += 1;
    else if (cell.kind === "seat") bySeatType[cell.seatTypeId] = (bySeatType[cell.seatTypeId] ?? 0) + 1;
  }
  const seats = Object.values(bySeatType).reduce((sum, n) => sum + n, 0);
  return { seats, aisles, bySeatType };
}
