"use client";

import Button from "@mui/material/Button";
import InputAdornment from "@mui/material/InputAdornment";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import { FilterX, Search } from "lucide-react";
import type { Cinema } from "@/services/cinemaApi";
import type { Room } from "@/services/roomApi";
import { SHOWTIME_STATUS_LABEL, type ShowtimeStatus } from "@/services/showtimeApi";

export interface ShowtimeFilterValues {
  keyword: string;
  cinemaId: number | "";
  roomId: number | "";
  language: string;
  fromDate: string;
  toDate: string;
  status: ShowtimeStatus | "";
}

export const EMPTY_FILTERS: ShowtimeFilterValues = {
  keyword: "", cinemaId: "", roomId: "", language: "", fromDate: "", toDate: "", status: "",
};

export const LANGUAGE_OPTIONS = [
  { value: "viet", label: "Tiếng Việt" },
  { value: "anh", label: "Tiếng Anh" },
  { value: "han", label: "Tiếng Hàn" },
  { value: "nhat", label: "Tiếng Nhật" },
  { value: "trung", label: "Tiếng Trung" },
];

interface ShowtimeFiltersProps {
  values: ShowtimeFilterValues;
  cinemas: Cinema[];
  rooms: Room[];
  roomsLoading: boolean;
  onChange: (patch: Partial<ShowtimeFilterValues>) => void;
  onReset: () => void;
}

const FIELD = { size: "small", fullWidth: true } as const;

export default function ShowtimeFilters({ values, cinemas, rooms, roomsLoading, onChange, onReset }: ShowtimeFiltersProps) {
  const dateError = Boolean(values.fromDate && values.toDate && values.fromDate > values.toDate);
  const hasFilter = Object.entries(values).some(([k, v]) => v !== EMPTY_FILTERS[k as keyof ShowtimeFilterValues]);

  return (
    <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
      <TextField {...FIELD} label="Tìm kiếm" placeholder="Tên phim hoặc phòng..." value={values.keyword}
        className="sm:col-span-2" onChange={(e) => onChange({ keyword: e.target.value })}
        slotProps={{ htmlInput: { maxLength: 100 }, input: {
          startAdornment: <InputAdornment position="start"><Search className="h-4 w-4 text-slate-400" /></InputAdornment>,
        } }} />

      <TextField {...FIELD} select label="Rạp" value={values.cinemaId}
        onChange={(e) => onChange({ cinemaId: e.target.value === "" ? "" : Number(e.target.value), roomId: "" })}>
        <MenuItem value="">Tất cả rạp</MenuItem>
        {cinemas.map((c) => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
      </TextField>

<TextField {...FIELD} select label="Ngôn ngữ" value={values.language}
        onChange={(e) => onChange({ language: e.target.value })}>
        <MenuItem value="">Tất cả ngôn ngữ</MenuItem>
        {LANGUAGE_OPTIONS.map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
      </TextField>

      <TextField {...FIELD} type="date" label="Từ ngày" value={values.fromDate}
        slotProps={{ inputLabel: { shrink: true } }} onChange={(e) => onChange({ fromDate: e.target.value })} />

      <TextField {...FIELD} type="date" label="Đến ngày" value={values.toDate} error={dateError}
        helperText={dateError ? "Phải sau hoặc bằng Từ ngày" : undefined}
        slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: values.fromDate || undefined } }}
        onChange={(e) => onChange({ toDate: e.target.value })} />

      <TextField {...FIELD} select label="Trạng thái" value={values.status}
        onChange={(e) => onChange({ status: e.target.value as ShowtimeStatus | "" })}>
        <MenuItem value="">Tất cả trạng thái</MenuItem>
        {(Object.keys(SHOWTIME_STATUS_LABEL) as ShowtimeStatus[]).map((s) => (
          <MenuItem key={s} value={s}>{SHOWTIME_STATUS_LABEL[s]}</MenuItem>
        ))}
      </TextField>

      <div className="flex items-start sm:col-span-2 lg:col-span-1">
        <Button fullWidth variant="outlined" color="inherit" disabled={!hasFilter} onClick={onReset}
          startIcon={<FilterX className="h-4 w-4" />} sx={{ height: 40 }}>
          Xóa bộ lọc
        </Button>
      </div>
    </div>
  );
}
