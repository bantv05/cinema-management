"use client";

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Skeleton from "@mui/material/Skeleton";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import { Armchair, LayoutGrid, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/apiClient";
import { cinemaApiService, type Cinema } from "@/services/cinemaApi";
import { ROOM_STATUS_LABEL, roomApiService, type Room } from "@/services/roomApi";
import ConfirmDeleteDialog from "../../components/ConfirmDeleteDialog";
import RoomFormDialog from "./components/RoomFormDialog";

type Loaded<T> = { key: string; data: T; error: string | null };

export default function RoomManagement() {
  const [cinemas, setCinemas] = useState<Cinema[]>([]);
  const [cinemaId, setCinemaId] = useState<number | "">("");
  const [reloadCount, setReloadCount] = useState(0);

  const roomsKey = `${cinemaId}|${reloadCount}`;
  const [rooms, setRooms] = useState<Loaded<Room[]>>({ key: "", data: [], error: null });
  const loading = rooms.key !== roomsKey;

  const [formRoom, setFormRoom] = useState<Room | "new" | null>(null);
  const [toDelete, setToDelete] = useState<Room | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let ignore = false;
    cinemaApiService.getAll()
      .then((res) => { if (!ignore) setCinemas(res); })
      .catch((error: unknown) => { if (!ignore) toast.error(getErrorMessage(error, "Không thể tải danh sách rạp")); });
    return () => { ignore = true; };
  }, []);

  useEffect(() => {
    let ignore = false;
    roomApiService.getAll(cinemaId === "" ? undefined : cinemaId)
      .then((res) => { if (!ignore) setRooms({ key: roomsKey, data: res, error: null }); })
      .catch((error: unknown) => {
        if (!ignore) setRooms({ key: roomsKey, data: [], error: getErrorMessage(error, "Không thể tải danh sách phòng") });
      });
    return () => { ignore = true; };
  }, [cinemaId, roomsKey]);

  const reload = () => setReloadCount((n) => n + 1);

  const handleDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await roomApiService.remove(toDelete.id);
      toast.success(`Đã xóa phòng ${toDelete.name}`);
      setToDelete(null);
      reload();
    } catch (error) {
      toast.error(getErrorMessage(error, "Không thể xóa phòng"));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Armchair className="h-7 w-7 text-indigo-600" aria-hidden />
          <div>
            <h2 className="text-xl font-semibold text-slate-900">Phòng chiếu</h2>
            <p className="text-sm text-slate-500">Quản lý phòng và sơ đồ ghế của từng rạp</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <TextField select size="small" label="Lọc theo rạp" value={cinemaId} sx={{ minWidth: 220 }}
            onChange={(e) => setCinemaId(e.target.value === "" ? "" : Number(e.target.value))}>
            <MenuItem value="">Tất cả rạp</MenuItem>
            {cinemas.map((c) => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
          </TextField>
          <Button variant="contained" startIcon={<Plus className="h-4 w-4" />} onClick={() => setFormRoom("new")}
            disabled={cinemas.length === 0}>
            Thêm phòng
          </Button>
        </div>
      </div>

      {!loading && rooms.error && (
        <Alert severity="error" action={<Button color="inherit" size="small" onClick={reload}>Thử lại</Button>}>
          {rooms.error}
        </Alert>
      )}

      <TableContainer className="rounded-xl border border-slate-200 bg-white">
        <Table size="small">
          <TableHead>
            <TableRow sx={{ "& th": { fontWeight: 600, color: "rgb(71 85 105)", bgcolor: "rgb(248 250 252)" } }}>
              <TableCell>Tên phòng</TableCell>
              <TableCell>Rạp</TableCell>
              <TableCell align="center">Kích thước</TableCell>
              <TableCell align="center">Số ghế</TableCell>
              <TableCell>Trạng thái</TableCell>
              <TableCell align="right">Thao tác</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading && Array.from({ length: 4 }, (_, i) => (
              <TableRow key={i}>
                {Array.from({ length: 6 }, (_, j) => <TableCell key={j}><Skeleton /></TableCell>)}
              </TableRow>
            ))}
            {!loading && rooms.data.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 6, color: "rgb(148 163 184)" }}>
                  {rooms.error ? "—" : "Chưa có phòng chiếu nào"}
                </TableCell>
              </TableRow>
            )}
            {!loading && rooms.data.map((room) => (
              <TableRow key={room.id} hover>
                <TableCell sx={{ fontWeight: 500 }}>{room.name}</TableCell>
                <TableCell>{room.cinemaName}</TableCell>
                <TableCell align="center">{room.totalRows} × {room.totalColumns}</TableCell>
                <TableCell align="center">{room.totalSeats}</TableCell>
                <TableCell>
                  <Chip size="small" label={ROOM_STATUS_LABEL[room.status]}
                    color={room.status === "ACTIVE" ? "success" : "warning"} variant="outlined" />
                </TableCell>
                <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                  <Tooltip title="Thiết kế sơ đồ ghế">
                    <IconButton component={Link} href={`/admin/rooms/${room.id}/seat-map`} size="small" color="primary">
                      <LayoutGrid className="h-4 w-4" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Sửa">
                    <IconButton size="small" onClick={() => setFormRoom(room)}><Pencil className="h-4 w-4" /></IconButton>
                  </Tooltip>
                  <Tooltip title="Xóa">
                    <IconButton size="small" color="error" onClick={() => setToDelete(room)}><Trash2 className="h-4 w-4" /></IconButton>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {formRoom && (
        <RoomFormDialog
          room={formRoom === "new" ? undefined : formRoom}
          cinemas={cinemas}
          defaultCinemaId={cinemaId === "" ? undefined : cinemaId}
          onClose={() => setFormRoom(null)}
          onSaved={() => { setFormRoom(null); reload(); }}
        />
      )}

      <ConfirmDeleteDialog
        open={toDelete !== null}
        title="Xóa phòng chiếu"
        message={`Xóa phòng "${toDelete?.name}"? Phòng đã có sơ đồ ghế hoặc suất chiếu sẽ không xóa được, hãy chuyển sang Bảo trì.`}
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setToDelete(null)}
      />
    </div>
  );
}
