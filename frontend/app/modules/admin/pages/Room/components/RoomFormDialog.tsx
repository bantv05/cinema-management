"use client";

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/apiClient";
import type { Cinema } from "@/services/cinemaApi";
import { ROOM_LIMITS, ROOM_STATUS_LABEL, roomApiService, type Room, type RoomStatus } from "@/services/roomApi";

interface RoomFormDialogProps {
  room?: Room;
  cinemas: Cinema[];
  defaultCinemaId?: number;
  onClose: () => void;
  onSaved: () => void;
}

const toInt = (value: string) => (value === "" ? NaN : Number(value));

export default function RoomFormDialog({ room, cinemas, defaultCinemaId, onClose, onSaved }: RoomFormDialogProps) {
  const isEdit = Boolean(room);
  const [cinemaId, setCinemaId] = useState<number | "">(room?.cinemaId ?? defaultCinemaId ?? "");
  const [name, setName] = useState(room?.name ?? "");
  const [rows, setRows] = useState(String(room?.totalRows ?? 8));
  const [columns, setColumns] = useState(String(room?.totalColumns ?? 12));
  const [status, setStatus] = useState<RoomStatus>(room?.status ?? "ACTIVE");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rowsNum = toInt(rows);
  const colsNum = toInt(columns);
  const rowsInvalid = !Number.isInteger(rowsNum) || rowsNum < 1 || rowsNum > ROOM_LIMITS.maxRows;
  const colsInvalid = !Number.isInteger(colsNum) || colsNum < 1 || colsNum > ROOM_LIMITS.maxColumns;
  const canSubmit = cinemaId !== "" && name.trim() !== "" && name.trim().length <= 50 && !rowsInvalid && !colsInvalid;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);
    const body = { cinemaId, name: name.trim(), totalRows: rowsNum, totalColumns: colsNum, status };
    try {
      if (room) {
        await roomApiService.update(room.id, body);
        toast.success("Cập nhật phòng chiếu thành công");
      } else {
        await roomApiService.create(body);
        toast.success("Tạo phòng chiếu thành công");
      }
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err, isEdit ? "Không thể cập nhật phòng" : "Không thể tạo phòng"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open onClose={submitting ? undefined : onClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit} noValidate>
        <DialogTitle>{isEdit ? `Sửa phòng: ${room?.name}` : "Thêm phòng chiếu"}</DialogTitle>
        <DialogContent className="space-y-4">
          {error && <Alert severity="error">{error}</Alert>}
          <TextField select label="Rạp" value={cinemaId} required fullWidth margin="dense"
            onChange={(e) => setCinemaId(Number(e.target.value))}>
            {cinemas.map((c) => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
          </TextField>
          <TextField label="Tên phòng" value={name} required fullWidth autoFocus
            onChange={(e) => setName(e.target.value)}
            error={name.trim().length > 50} helperText={name.trim().length > 50 ? "Tối đa 50 ký tự" : undefined} />
          <div className="grid grid-cols-2 gap-4">
            <TextField label="Số hàng" type="number" value={rows} required
              onChange={(e) => setRows(e.target.value)} error={rowsInvalid}
              helperText={`1 - ${ROOM_LIMITS.maxRows} (A-Z)`} slotProps={{ htmlInput: { min: 1, max: ROOM_LIMITS.maxRows } }} />
            <TextField label="Số cột" type="number" value={columns} required
              onChange={(e) => setColumns(e.target.value)} error={colsInvalid}
              helperText={`1 - ${ROOM_LIMITS.maxColumns}`} slotProps={{ htmlInput: { min: 1, max: ROOM_LIMITS.maxColumns } }} />
          </div>
          {isEdit && (
            <p className="text-xs text-slate-500">
              Phòng đã có sơ đồ ghế thì không đổi được số hàng/cột ở đây, hãy chỉnh trong Thiết kế sơ đồ ghế.
            </p>
          )}
          <TextField select label="Trạng thái" value={status} fullWidth
            onChange={(e) => setStatus(e.target.value as RoomStatus)}>
            {(Object.keys(ROOM_STATUS_LABEL) as RoomStatus[]).map((s) => (
              <MenuItem key={s} value={s}>{ROOM_STATUS_LABEL[s]}</MenuItem>
            ))}
          </TextField>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} disabled={submitting}>Hủy</Button>
          <Button type="submit" variant="contained" disabled={!canSubmit || submitting}
            startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : undefined}>
            {isEdit ? "Lưu thay đổi" : "Tạo phòng"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
