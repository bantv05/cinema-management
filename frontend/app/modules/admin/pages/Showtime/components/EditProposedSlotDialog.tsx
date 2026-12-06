"use client";

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import TextField from "@mui/material/TextField";
import { Clock, Pencil, Trash2 } from "lucide-react";
import React, { useState } from "react";
import type { Movie } from "@/services/movieApi";
import type { Room } from "@/services/roomApi";
import type { ProposedShowtime } from "./CreateShowtimeModal";

interface EditProposedSlotDialogProps {
  open: boolean;
  slot: ProposedShowtime | null;
  movies: Movie[];
  rooms: Room[];
  existingSlots?: ProposedShowtime[];
  onClose: () => void;
  onSave: (updated: ProposedShowtime) => void;
  onDelete: (slotId: string) => void;
}

function parseTimeToMinutes(timeStr: string) {
  const [h = "0", m = "0"] = timeStr.split(":");
  return Number(h) * 60 + Number(m);
}

function formatMinutes(totalMins: number) {
  const h = Math.floor(totalMins / 60)
    .toString()
    .padStart(2, "0");
  const m = (totalMins % 60).toString().padStart(2, "0");
  return `${h}:${m}`;
}

export default function EditProposedSlotDialog({
  open,
  slot,
  movies,
  rooms,
  existingSlots,
  onClose,
  onSave,
  onDelete,
}: EditProposedSlotDialogProps) {
  const [movieId, setMovieId] = useState<number | "">(() => slot?.movieId ?? "");
  const [roomId, setRoomId] = useState<number | "">(() => slot?.roomId ?? "");
  const [date, setDate] = useState(() => slot?.date ?? "");
  const [startTime, setStartTime] = useState(() => slot?.startTime ?? "");
  const [endTime, setEndTime] = useState(() => slot?.endTime ?? "");
  const [basePrice, setBasePrice] = useState<number>(() => slot?.basePrice ?? 85000);
  const [format, setFormat] = useState<string>(() => slot?.format || "2D");
  const [language, setLanguage] = useState<string>(() => slot?.language || "Phụ đề Tiếng Việt");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleMovieChange = (newMovieId: number) => {
    setMovieId(newMovieId);
    const movie = movies.find((m) => m.id === newMovieId);
    if (movie && startTime) {
      const startMins = parseTimeToMinutes(startTime);
      const finishMins = startMins + (movie.durationMinutes || 100);
      setEndTime(formatMinutes(finishMins));
    }
  };

  const handleStartTimeChange = (newStartTime: string) => {
    setStartTime(newStartTime);
    const movie = movies.find((m) => m.id === movieId);
    if (movie && newStartTime) {
      const startMins = parseTimeToMinutes(newStartTime);
      const finishMins = startMins + (movie.durationMinutes || 100);
      setEndTime(formatMinutes(finishMins));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!slot) return;

    if (!movieId) {
      setErrorMsg("Vui lòng chọn phim.");
      return;
    }
    if (!roomId) {
      setErrorMsg("Vui lòng chọn phòng chiếu.");
      return;
    }
    if (!date || !startTime) {
      setErrorMsg("Vui lòng chọn ngày và giờ bắt đầu.");
      return;
    }

    const movie = movies.find((m) => m.id === movieId);
    const room = rooms.find((r) => r.id === roomId);

    if (movie && movie.releaseDate && date < movie.releaseDate) {
      setErrorMsg(`Phim "${movie.title}" khởi chiếu từ ${movie.releaseDate}.`);
      return;
    }
    if (movie && movie.endDate && date > movie.endDate) {
      setErrorMsg(`Phim "${movie.title}" đã ngừng chiếu sau ${movie.endDate}.`);
      return;
    }

    const startMins = parseTimeToMinutes(startTime);
    const duration = movie?.durationMinutes ?? slot.durationMinutes ?? 100;
    const finishMins = startMins + duration;

    if (existingSlots && existingSlots.length > 0) {
      const conflict = existingSlots.find((s) => {
        if (s.id === slot.id) return false;
        if (s.roomId !== Number(roomId) || s.date !== date) return false;
        const sStart = parseTimeToMinutes(s.startTime);
        const sEnd = parseTimeToMinutes(s.endTime);
        return startMins < sEnd && finishMins > sStart;
      });

      if (conflict) {
        setErrorMsg(
          `Trùng giờ với suất "${conflict.movieTitle}" (${conflict.startTime} - ${conflict.endTime}).`
        );
        return;
      }
    }

    const isGolden = startMins >= 18 * 60 && startMins <= 22 * 60;

    const updated: ProposedShowtime = {
      ...slot,
      movieId: Number(movieId),
      movieTitle: movie?.title ?? slot.movieTitle,
      moviePosterUrl: movie?.posterUrl ?? slot.moviePosterUrl,
      durationMinutes: movie?.durationMinutes ?? slot.durationMinutes,
      roomId: Number(roomId),
      roomName: room?.name ?? slot.roomName,
      date,
      startTime,
      endTime: endTime || slot.endTime,
      startDateTime: `${date}T${startTime}:00`,
      basePrice,
      isGoldenHour: isGolden,
      format,
      language,
    };

    onSave(updated);
  };

  const currentMovie = movies.find((m) => m.id === movieId);

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit}>
        <DialogTitle sx={{ pb: 1, borderBottom: "1px solid", borderColor: "divider" }}>
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Pencil className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800">Chỉnh sửa suất chiếu đề xuất</h3>
              <p className="text-xs text-slate-500">
                Tùy chỉnh thông tin suất chiếu trên lưới trước khi lưu hàng loạt
              </p>
            </div>
          </div>
        </DialogTitle>

        <DialogContent sx={{ p: 3, display: "flex", flexDirection: "column", gap: 2.5 }}>
          {errorMsg && (
            <Alert severity="error" icon={false} onClose={() => setErrorMsg(null)}>
              {errorMsg}
            </Alert>
          )}

          <FormControl fullWidth size="small">
            <InputLabel id="proposed-movie-label">Phim chiếu</InputLabel>
            <Select
              labelId="proposed-movie-label"
              label="Phim chiếu"
              value={movieId}
              onChange={(e) => handleMovieChange(Number(e.target.value))}
            >
              {movies.map((m) => (
                <MenuItem key={m.id} value={m.id}>
                  {m.title} ({m.durationMinutes} phút)
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth size="small">
            <InputLabel id="proposed-room-label">Phòng chiếu</InputLabel>
            <Select
              labelId="proposed-room-label"
              label="Phòng chiếu"
              value={roomId}
              onChange={(e) => setRoomId(Number(e.target.value))}
            >
              {rooms.map((r) => (
                <MenuItem key={r.id} value={r.id}>
                  {r.name} ({r.totalSeats} ghế)
                </MenuItem>
              ))}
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
              value={startTime}
              slotProps={{ inputLabel: { shrink: true } }}
              onChange={(e) => handleStartTimeChange(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TextField
              size="small"
              type="time"
              label="Giờ kết thúc"
              value={endTime}
              slotProps={{ inputLabel: { shrink: true } }}
              onChange={(e) => setEndTime(e.target.value)}
              required
            />
            <TextField
              size="small"
              type="number"
              label="Giá vé cơ bản (đ)"
              value={basePrice}
              slotProps={{ htmlInput: { step: 5000, min: 10000 } }}
              onChange={(e) => setBasePrice(Number(e.target.value))}
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormControl size="small">
              <InputLabel id="proposed-format-label">Định dạng</InputLabel>
              <Select
                labelId="proposed-format-label"
                label="Định dạng"
                value={format}
                onChange={(e) => setFormat(e.target.value)}
              >
                <MenuItem value="2D">2D</MenuItem>
                <MenuItem value="3D">3D</MenuItem>
                <MenuItem value="IMAX 2D">IMAX 2D</MenuItem>
                <MenuItem value="IMAX 3D">IMAX 3D</MenuItem>
              </Select>
            </FormControl>

            <FormControl size="small">
              <InputLabel id="proposed-lang-label">Ngôn ngữ</InputLabel>
              <Select
                labelId="proposed-lang-label"
                label="Ngôn ngữ"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              >
                <MenuItem value="Phụ đề Tiếng Việt">Phụ đề Tiếng Việt</MenuItem>
                <MenuItem value="Lồng tiếng Tiếng Việt">Lồng tiếng Tiếng Việt</MenuItem>
                <MenuItem value="Tiếng Anh (Phụ đề)">Tiếng Anh (Phụ đề)</MenuItem>
                <MenuItem value="Bản gốc">Bản gốc</MenuItem>
              </Select>
            </FormControl>
          </div>

          {currentMovie && (
            <div className="flex items-center gap-1.5 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              <span>
                Thời lượng phim: <strong>{currentMovie.durationMinutes} phút</strong>. Suất chiếu kéo dài từ{" "}
                <strong>{startTime}</strong> đến <strong>{endTime}</strong>.
              </span>
            </div>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2, borderTop: "1px solid", borderColor: "divider", justifyContent: "space-between" }}>
          <Button
            variant="outlined"
            color="error"
            startIcon={<Trash2 className="h-4 w-4" />}
            onClick={() => slot && onDelete(slot.id)}
          >
            Xóa suất này
          </Button>
          <div className="flex items-center gap-2">
            <Button variant="outlined" color="inherit" onClick={onClose}>
              Hủy
            </Button>
            <Button type="submit" variant="contained" color="primary">
              Lưu thay đổi
            </Button>
          </div>
        </DialogActions>
      </form>
    </Dialog>
  );
}
