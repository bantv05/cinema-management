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
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import { CalendarDays, CalendarX2, List, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { getErrorMessage, type PageResponse } from "@/lib/apiClient";
import Pagination from "@/app/modules/admin/components/Pagination";
import { cinemaApiService, type Cinema } from "@/services/cinemaApi";
import { roomApiService, type Room } from "@/services/roomApi";
import { showtimeApiService, type Showtime } from "@/services/showtimeApi";
import ShowtimeFilters, { EMPTY_FILTERS, type ShowtimeFilterValues } from "./components/ShowtimeFilters";
import ShowtimeTable from "./components/ShowtimeTable";
import CreateShowtimeModal from "./components/CreateShowtimeModal";
import EditShowtimeModal from "./components/EditShowtimeModal";

const PAGE_SIZES = [10, 20, 50];
const SEARCH_DELAY_MS = 400;

type ListState = { key: string; data: PageResponse<Showtime> | null; error: string | null };
type RoomState = { cinemaId: number | ""; rooms: Room[] };

export default function ShowtimeManagement() {
  const [view, setView] = useState<"list" | "calendar">("list");
  const [filters, setFilters] = useState<ShowtimeFilterValues>(EMPTY_FILTERS);
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(PAGE_SIZES[0]);
  const [reloadCount, setReloadCount] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [editingShowtime, setEditingShowtime] = useState<Showtime | null>(null);
  const [deletingShowtime, setDeletingShowtime] = useState<Showtime | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [cinemas, setCinemas] = useState<Cinema[]>([]);
  const [roomState, setRoomState] = useState<RoomState>({ cinemaId: "", rooms: [] });
  const roomsLoading = filters.cinemaId !== "" && roomState.cinemaId !== filters.cinemaId;

  const dateInvalid = Boolean(filters.fromDate && filters.toDate && filters.fromDate > filters.toDate);
  const query = { ...filters, keyword, page, size };
  const queryKey = JSON.stringify({ ...query, reloadCount });
  const [list, setList] = useState<ListState>({ key: "", data: null, error: null });
  const loading = !dateInvalid && list.key !== queryKey;

  useEffect(() => {
    const id = setTimeout(() => setKeyword(filters.keyword), SEARCH_DELAY_MS);
    return () => clearTimeout(id);
  }, [filters.keyword]);

  useEffect(() => {
    cinemaApiService.getAll().then(setCinemas).catch(() => setCinemas([]));
  }, []);

  useEffect(() => {
    const cinemaId = filters.cinemaId;
    if (cinemaId === "") return;
    let ignore = false;
    roomApiService.getAll(cinemaId)
      .then((rooms) => { if (!ignore) setRoomState({ cinemaId, rooms }); })
      .catch(() => { if (!ignore) setRoomState({ cinemaId, rooms: [] }); });
    return () => { ignore = true; };
  }, [filters.cinemaId]);

  useEffect(() => {
    if (dateInvalid) return;
    let ignore = false;
    const key = queryKey;
    const { cinemaId, roomId, status, ...rest } = JSON.parse(key) as typeof query;
    showtimeApiService
      .getShowtimes({ ...rest, cinemaId: cinemaId || undefined, roomId: roomId || undefined, status: status || undefined })
      .then((data) => { if (!ignore) setList({ key, data, error: null }); })
      .catch((error) => {
        if (!ignore) setList({ key, data: null, error: getErrorMessage(error, "Không thể tải danh sách suất chiếu") });
      });
    return () => { ignore = true; };
  }, [queryKey, dateInvalid]);

  const changeFilters = (patch: Partial<ShowtimeFilterValues>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
    setPage(0);
  };
  const resetFilters = () => {
    setFilters(EMPTY_FILTERS);
    setKeyword("");
    setPage(0);
  };

  const handleDeleteConfirm = async () => {
    if (!deletingShowtime) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await showtimeApiService.delete(deletingShowtime.id);
      setDeletingShowtime(null);
      setReloadCount((n) => n + 1);
    } catch (err) {
      setDeleteError(getErrorMessage(err, "Không thể xóa suất chiếu"));
    } finally {
      setDeleting(false);
    }
  };

  const data = list.key === queryKey ? list.data : null;
  const error = list.key === queryKey ? list.error : null;
  const rooms = filters.cinemaId === "" ? [] : roomState.rooms;

  return (
    <div className="space-y-4 p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-800">Quản lý suất chiếu phim</h1>
          <p className="text-sm text-slate-500">Lọc và theo dõi suất chiếu theo rạp, phòng, ngày và trạng thái.</p>
        </div>
        <div className="flex items-center gap-2">
          <ToggleButtonGroup size="small" exclusive value={view} onChange={(_, v) => v && setView(v)}>
            <ToggleButton value="list" sx={{ gap: 0.75, px: 1.5 }}><List className="h-4 w-4" />Danh sách</ToggleButton>
            <ToggleButton value="calendar" sx={{ gap: 0.75, px: 1.5 }}><CalendarDays className="h-4 w-4" />Lịch</ToggleButton>
          </ToggleButtonGroup>
          <Button variant="contained" startIcon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
            Thêm suất chiếu
          </Button>
        </div>
      </div>

      {view === "calendar" ? (
        <Alert severity="info">Chế độ xem lịch sẽ được làm ở bước sau.</Alert>
      ) : (
        <>
          <ShowtimeFilters values={filters} cinemas={cinemas} rooms={rooms} roomsLoading={roomsLoading}
            onChange={changeFilters} onReset={resetFilters} />

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            {error ? (
              <div className="p-4">
                <Alert severity="error"
                  action={<Button color="inherit" size="small" onClick={() => setReloadCount((n) => n + 1)}>Thử lại</Button>}>
                  {error}
                </Alert>
              </div>
            ) : !loading && data && data.content.length === 0 ? (
              <EmptyState filtered={JSON.stringify(filters) !== JSON.stringify(EMPTY_FILTERS)} onReset={resetFilters} />
            ) : (
              <ShowtimeTable
                items={data?.content ?? []}
                loading={loading || dateInvalid}
                onEdit={(s) => setEditingShowtime(s)}
                onDelete={(s) => {
                  setDeleteError(null);
                  setDeletingShowtime(s);
                }}
              />
            )}

            {data && data.totalElements > 0 && (
              <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 sm:flex-row">
                <p className="text-sm text-slate-500">
                  {data.page * data.size + 1}–{data.page * data.size + data.content.length} / {data.totalElements} suất chiếu
                </p>
                <div className="flex items-center gap-3">
                  <Pagination page={data.page} totalPages={data.totalPages} onPageChange={setPage} />
                  <TextField select size="small" value={size} label="Mỗi trang" sx={{ width: 100 }}
                    onChange={(e) => { setSize(Number(e.target.value)); setPage(0); }}>
                    {PAGE_SIZES.map((n) => <MenuItem key={n} value={n}>{n}</MenuItem>)}
                  </TextField>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      <CreateShowtimeModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSuccess={() => {
          setCreateOpen(false);
          setReloadCount((n) => n + 1);
        }}
      />

      <EditShowtimeModal
        key={editingShowtime ? String(editingShowtime.id) : "closed"}
        open={Boolean(editingShowtime)}
        showtime={editingShowtime}
        onClose={() => setEditingShowtime(null)}
        onSuccess={() => {
          setEditingShowtime(null);
          setReloadCount((n) => n + 1);
        }}
      />

      <Dialog
        open={Boolean(deletingShowtime)}
        onClose={() => !deleting && setDeletingShowtime(null)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: "bold", color: "error.main" }}>
          Xác nhận xóa suất chiếu
        </DialogTitle>
        <DialogContent>
          {deleteError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {deleteError}
            </Alert>
          )}
          {deletingShowtime && (
            <div className="space-y-2 text-sm text-slate-700">
              <p>
                Bạn có chắc chắn muốn xóa suất chiếu phim{" "}
                <strong className="text-slate-900">{deletingShowtime.movieTitle}</strong> tại{" "}
                <strong className="text-slate-900">{deletingShowtime.roomName}</strong> (
                {deletingShowtime.cinemaName}) không?
              </p>
              <p className="text-xs text-slate-500">
                Thời gian: <strong>{deletingShowtime.startTime.replace("T", " ")}</strong>
              </p>
              <p className="text-xs font-medium text-rose-600">
                Lưu ý: Không thể hoàn tác hành động này.
              </p>
            </div>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button
            variant="outlined"
            color="inherit"
            onClick={() => setDeletingShowtime(null)}
            disabled={deleting}
          >
            Hủy
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleDeleteConfirm}
            disabled={deleting}
            startIcon={deleting && <CircularProgress size={16} color="inherit" />}
          >
            {deleting ? "Đang xóa..." : "Xác nhận xóa"}
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}

function EmptyState({ filtered, onReset }: { filtered: boolean; onReset: () => void }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-14 text-center">
      <CalendarX2 className="h-10 w-10 text-slate-300" />
      <p className="font-medium text-slate-700">{filtered ? "Không có suất chiếu phù hợp" : "Chưa có suất chiếu nào"}</p>
      <p className="text-sm text-slate-500">
        {filtered ? "Thử đổi hoặc xóa bộ lọc." : "Bấm “Thêm suất chiếu” để tạo suất đầu tiên."}
      </p>
      {filtered && <Button size="small" onClick={onReset}>Xóa bộ lọc</Button>}
    </div>
  );
}
