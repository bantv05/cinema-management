"use client";

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import TextField from "@mui/material/TextField";
import { Clock, Pencil } from "lucide-react";
import React, { useEffect, useState } from "react";
import { getErrorMessage } from "@/lib/apiClient";
import { movieApiService, type Movie } from "@/services/movieApi";
import { roomApiService, type Room } from "@/services/roomApi";
import {
  showtimeApiService,
  type Showtime,
  type ShowtimeRequest,
  type ShowtimeStatus,
  SHOWTIME_STATUS_LABEL,
} from "@/services/showtimeApi";

interface EditShowtimeModalProps {
  open: boolean;
  showtime: Showtime | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function EditShowtimeModal({
  open,
  showtime,
  onClose,
  onSuccess,
}: EditShowtimeModalProps) {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(false);

  const [movieId, setMovieId] = useState<number | "">(() => showtime?.movieId ?? "");
  const [roomId, setRoomId] = useState<number | "">(() => showtime?.roomId ?? "");
  const [date, setDate] = useState(() => showtime?.startTime?.split("T")[0] ?? "");
  const [time, setTime] = useState(() => showtime?.startTime?.split("T")[1]?.slice(0, 5) ?? "");
  const [basePrice, setBasePrice] = useState<number>(() => showtime?.basePrice ?? 85000);
  const [status, setStatus] = useState<ShowtimeStatus>(() => showtime?.status ?? "SCHEDULED");

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!showtime || !open) return;
    let ignore = false;

    Promise.resolve().then(() => {
      if (!ignore) setLoadingInitial(true);
    });

    Promise.all([
      movieApiService.getMovies({ size: 10 }).catch(() => null),
      roomApiService.getAll(showtime.cinemaId).catch(() => []),
    ])
      .then(([moviePage, roomList]) => {
        if (ignore) return;
        if (moviePage?.content) {
          setMovies(moviePage.content.filter((m) => m.status !== "ENDED"));
        }
        setRooms(roomList.filter((r) => r.status === "ACTIVE"));
      })
      .finally(() => {
        if (!ignore) setLoadingInitial(false);
      });

    return () => {
      ignore = true;
    };
  }, [showtime, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showtime) return;

    if (!movieId) {
      setErrorMsg("Vui lòng chọn phim");
      return;
    }
    if (!roomId) {
      setErrorMsg("Vui lòng chọn phòng chiếu");
      return;
    }
    if (!date || !time) {
      setErrorMsg("Vui lòng chọn đầy đủ ngày và giờ bắt đầu");
      return;
    }
    if (!basePrice || basePrice <= 0) {
      setErrorMsg("Giá vé cơ bản phải lớn hơn 0");
      return;
    }

    setSaving(true);
    setErrorMsg(null);

    const payload: ShowtimeRequest = {
      movieId: Number(movieId),
      roomId: Number(roomId),
      startTime: `${date}T${time}:00`,
      basePrice,
      status,
    };

    try {
      await showtimeApiService.update(showtime.id, payload);
      onSuccess();
    } catch (err) {
      setErrorMsg(getErrorMessage(err, "Không thể cập nhật suất chiếu"));
    } finally {
      setSaving(false);
    }
  };

  const selectedMovie = movies.find((m) => m.id === movieId);

  return (
    <Dialog open={open} onClose={() => !saving && onClose()} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit}>
        <DialogTitle sx={{ pb: 1, borderBottom: "1px solid", borderColor: "divider" }}>
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Pencil className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800">
                Chỉnh sửa suất chiếu #{showtime?.id}
              </h3>
              <p className="text-xs text-slate-500">
                {showtime?.cinemaName} · {showtime?.roomName}
              </p>
            </div>
          </div>
        </DialogTitle>

        <DialogContent sx={{ p: 3, display: "flex", flexDirection: "column", gap: 2.5 }}>
          {errorMsg && (
            <Alert severity="error" onClose={() => setErrorMsg(null)}>
              {errorMsg}
            </Alert>
          )}

          {loadingInitial && (
            <div className="flex items-center justify-center py-4">
              <CircularProgress size={24} />
            </div>
          )}

          <FormControl fullWidth size="small">
            <InputLabel id="edit-movie-label">Bộ phim</InputLabel>
            <Select
              labelId="edit-movie-label"
              label="Bộ phim"
              value={movieId}
              onChange={(e) => setMovieId(Number(e.target.value))}
            >
              {movies.map((m) => (
                <MenuItem key={m.id} value={m.id}>
                  {m.title} ({m.durationMinutes} phút)
                </MenuItem>
              ))}
              {showtime && !movies.some((m) => m.id === showtime.movieId) && (
                <MenuItem value={showtime.movieId}>{showtime.movieTitle} (Hiện tại)</MenuItem>
              )}
            </Select>
          </FormControl>

          <FormControl fullWidth size="small">
            <InputLabel id="edit-room-label">Phòng chiếu</InputLabel>
            <Select
              labelId="edit-room-label"
              label="Phòng chiếu"
              value={roomId}
              onChange={(e) => setRoomId(Number(e.target.value))}
            >
              {rooms.map((r) => (
                <MenuItem key={r.id} value={r.id}>
                  {r.name} ({r.totalSeats} ghế)
                </MenuItem>
              ))}
              {showtime && !rooms.some((r) => r.id === showtime.roomId) && (
                <MenuItem value={showtime.roomId}>{showtime.roomName} (Hiện tại)</MenuItem>
              )}
            </Select>
          </FormControl>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TextField
              size="small"
              type="date"
              label="Ngày chiếu"
              value={date}
              slotProps={{ inputLabel: { shrink: true } }}
              onChange={(e) => setDate(e.target.value)}
              required
            />
            <TextField
              size="small"
              type="time"
              label="Giờ bắt đầu"
              value={time}
              slotProps={{ inputLabel: { shrink: true } }}
              onChange={(e) => setTime(e.target.value)}
              required
            />
          </div>

          {selectedMovie && (
            <div className="flex items-center gap-1.5 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              <span>Thời lượng phim: <strong>{selectedMovie.durationMinutes} phút</strong>.</span>
              <span className="text-slate-400">Giờ kết thúc sẽ tự động được hệ thống tính toán.</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TextField
              size="small"
              type="number"
              label="Giá vé cơ bản (đ)"
              value={basePrice}
              slotProps={{ htmlInput: { step: 5000, min: 10000 } }}
              onChange={(e) => setBasePrice(Number(e.target.value))}
              required
            />

            <FormControl size="small">
              <InputLabel id="edit-status-label">Trạng thái</InputLabel>
              <Select
                labelId="edit-status-label"
                label="Trạng thái"
                value={status}
                onChange={(e) => setStatus(e.target.value as ShowtimeStatus)}
              >
                {(Object.keys(SHOWTIME_STATUS_LABEL) as ShowtimeStatus[]).map((st) => (
                  <MenuItem key={st} value={st}>
                    {SHOWTIME_STATUS_LABEL[st]}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </div>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2, borderTop: "1px solid", borderColor: "divider" }}>
          <Button variant="outlined" color="inherit" onClick={onClose} disabled={saving}>
            Hủy
          </Button>
          <Button
            type="submit"
            variant="contained"
            color="primary"
            disabled={saving}
            startIcon={saving && <CircularProgress size={16} color="inherit" />}
          >
            {saving ? "Đang lưu..." : "Lưu thay đổi"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
