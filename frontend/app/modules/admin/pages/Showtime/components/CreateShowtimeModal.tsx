"use client";

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import {
  CalendarDays,
  Check,
  CheckSquare,
  Clock,
  Film,
  Pencil,
  Plus,
  PlusCircle,
  Search,
  Sparkles,
  Square,
  X,
} from "lucide-react";
import React, { useEffect, useMemo, useState } from "react";
import { getErrorMessage } from "@/lib/apiClient";
import { cinemaApiService, type Cinema } from "@/services/cinemaApi";
import { movieApiService, type Movie } from "@/services/movieApi";
import { roomApiService, type Room } from "@/services/roomApi";
import { showtimeApiService, type Showtime } from "@/services/showtimeApi";
import EditProposedSlotDialog from "./EditProposedSlotDialog";

interface CreateShowtimeModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export interface ProposedShowtime {
  id: string;
  movieId: number;
  movieTitle: string;
  moviePosterUrl?: string | null;
  durationMinutes: number;
  roomId: number;
  roomName: string;
  date: string;
  startTime: string;
  endTime: string;
  startDateTime: string;
  basePrice: number;
  isGoldenHour: boolean;
  colorIdx: number;
  format?: string;
  language?: string;
}

const MOVIE_COLOR_PALETTES = [
  { bg: "bg-blue-50 border-blue-200 text-blue-900", tag: "bg-blue-500", text: "text-blue-700" },
  { bg: "bg-purple-50 border-purple-200 text-purple-900", tag: "bg-purple-500", text: "text-purple-700" },
  { bg: "bg-emerald-50 border-emerald-200 text-emerald-900", tag: "bg-emerald-500", text: "text-emerald-700" },
  { bg: "bg-amber-50 border-amber-200 text-amber-900", tag: "bg-amber-500", text: "text-amber-700" },
  { bg: "bg-rose-50 border-rose-200 text-rose-900", tag: "bg-rose-500", text: "text-rose-700" },
  { bg: "bg-cyan-50 border-cyan-200 text-cyan-900", tag: "bg-cyan-500", text: "text-cyan-700" },
  { bg: "bg-indigo-50 border-indigo-200 text-indigo-900", tag: "bg-indigo-500", text: "text-indigo-700" },
];

const WEEKDAY = ["CN", "Th 2", "Th 3", "Th 4", "Th 5", "Th 6", "Th 7"];
const CLEANUP_BUFFER_MINS = 15;

function formatMinutes(totalMins: number) {
  const h = Math.floor(totalMins / 60)
    .toString()
    .padStart(2, "0");
  const m = (totalMins % 60).toString().padStart(2, "0");
  return `${h}:${m}`;
}

function parseTimeToMinutes(timeStr: string) {
  const [h = "0", m = "0"] = timeStr.split(":");
  return Number(h) * 60 + Number(m);
}

function toLocalDateString(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getDateOffsetString(plusDays = 1) {
  const d = new Date();
  d.setDate(d.getDate() + plusDays);
  return toLocalDateString(d);
}

function extractDateAndMinutes(isoDateTime: string): { date: string; minutes: number } | null {
  if (!isoDateTime || !isoDateTime.includes("T")) return null;
  const [date, timePart] = isoDateTime.split("T");
  if (!date || !timePart) return null;
  return { date, minutes: parseTimeToMinutes(timePart.slice(0, 5)) };
}

export default function CreateShowtimeModal({ open, onClose, onSuccess }: CreateShowtimeModalProps) {
  const [cinemas, setCinemas] = useState<Cinema[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(false);

  const [creationMode, setCreationMode] = useState<"auto" | "manual">("auto");

  const [selectedCinemaId, setSelectedCinemaId] = useState<number | "">("");
  const [fromDate, setFromDate] = useState(() => getDateOffsetString(1));
  const [toDate, setToDate] = useState(() => getDateOffsetString(3));
  const [operatingStart, setOperatingStart] = useState("09:00");
  const [operatingEnd, setOperatingEnd] = useState("23:30");
  const [basePrice, setBasePrice] = useState<number>(85000);

  const [manualMovieId, setManualMovieId] = useState<number | "">("");
  const [manualRoomId, setManualRoomId] = useState<number | "">("");
  const [manualDate, setManualDate] = useState(() => getDateOffsetString(1));
  const [manualStartTime, setManualStartTime] = useState("19:00");
  const [manualBasePrice, setManualBasePrice] = useState<number>(85000);
  const [manualFormat, setManualFormat] = useState<string>("2D");
  const [manualLanguage, setManualLanguage] = useState<string>("Phụ đề Tiếng Việt");

  const [movieSearch, setMovieSearch] = useState("");
  const [selectedMovieIds, setSelectedMovieIds] = useState<number[]>([]);

  const [proposedShowtimes, setProposedShowtimes] = useState<ProposedShowtime[]>([]);
  const [selectedDateTab, setSelectedDateTab] = useState<string>("");
  const [editingSlot, setEditingSlot] = useState<ProposedShowtime | null>(null);

  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveProgress, setSaveProgress] = useState<{ current: number; total: number } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let ignore = false;

    Promise.resolve().then(() => {
      if (!ignore) {
        setLoadingInitial(true);
        setErrorMsg(null);
        setSuccessMsg(null);
        setProposedShowtimes([]);
        setSelectedMovieIds([]);
        setMovieSearch("");
      }
    });

    const fetchAllActiveMovies = async (): Promise<Movie[]> => {
      try {
        const firstPage = await movieApiService.getMovies({ page: 0, size: 20 });
        if (!firstPage?.content) return [];
        const all: Movie[] = [...firstPage.content];
        if (firstPage.totalPages > 1) {
          const rest = await Promise.all(
            Array.from({ length: Math.min(firstPage.totalPages - 1, 9) }, (_, i) =>
              movieApiService.getMovies({ page: i + 1, size: 20 }).catch(() => null),
            ),
          );
          rest.forEach((p) => {
            if (p?.content) all.push(...p.content);
          });
        }
        return all;
      } catch {
        return [];
      }
    };

    Promise.all([
      cinemaApiService.getAll().catch(() => []),
      fetchAllActiveMovies(),
    ])
      .then(([cinemaList, allMovies]) => {
        if (ignore) return;
        setCinemas(cinemaList);
        setSelectedCinemaId((prev) => (prev !== "" ? prev : cinemaList[0]?.id ?? ""));

        const activeMovies = allMovies.filter((m) => m.status !== "ENDED");
        setMovies(activeMovies);
      })
      .catch((err) => {
        if (!ignore) setErrorMsg(getErrorMessage(err, "Không thể tải dữ liệu rạp và phim."));
      })
      .finally(() => {
        if (!ignore) setLoadingInitial(false);
      });

    return () => {
      ignore = true;
    };
  }, [open]);

  useEffect(() => {
    if (!selectedCinemaId) return;
    let ignore = false;
    roomApiService
      .getAll(selectedCinemaId)
      .then((roomList) => {
        if (ignore) return;
        const readyRooms = roomList.filter((r) => r.status === "ACTIVE" && (r.totalSeats ?? 0) > 0);
        setRooms(readyRooms);
        setManualRoomId((prev) =>
          readyRooms.some((r) => r.id === prev) ? prev : "",
        );
      })
      .catch(() => {
        if (!ignore) setRooms([]);
      });
    return () => {
      ignore = true;
    };
  }, [selectedCinemaId]);

  const filteredMovies = useMemo(() => {
    const q = movieSearch.trim().toLowerCase();
    if (!q) return movies;
    return movies.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.categories.some((c) => c.name.toLowerCase().includes(q)),
    );
  }, [movies, movieSearch]);

  const toggleMovieSelection = (movieId: number) => {
    setSelectedMovieIds((prev) =>
      prev.includes(movieId) ? prev.filter((id) => id !== movieId) : [...prev, movieId],
    );
  };

  const handleSelectAllMovies = () => {
    if (filteredMovies.length === 0) return;
    const allFilteredSelected = filteredMovies.every((m) => selectedMovieIds.includes(m.id));
    if (allFilteredSelected) {
      setSelectedMovieIds([]);
    } else {
      setSelectedMovieIds(filteredMovies.map((m) => m.id));
    }
  };

  const dateList = useMemo(() => {
    if (!fromDate || !toDate || fromDate > toDate) return [];
    const dates: string[] = [];
    const [sy, sm, sd] = fromDate.split("-").map(Number);
    const [ey, em, ed] = toDate.split("-").map(Number);
    const cur = new Date(sy, sm - 1, sd);
    const end = new Date(ey, em - 1, ed);
    while (cur <= end) {
      dates.push(toLocalDateString(cur));
      cur.setDate(cur.getDate() + 1);
    }
    return dates;
  }, [fromDate, toDate]);

  const activeDateTab =
    selectedDateTab && dateList.includes(selectedDateTab) ? selectedDateTab : (dateList[0] ?? "");

  // Tải suất chiếu đã có trong DB của rạp để xếp tự động tránh trùng giờ
  const fetchExistingShowtimes = async (
    cinemaId: number,
    startDate: string,
    endDate: string,
  ): Promise<Showtime[]> => {
    try {
      const first = await showtimeApiService.getShowtimes({
        cinemaId,
        fromDate: startDate,
        toDate: endDate,
        page: 0,
        size: 100,
      });
      const list: Showtime[] = [...(first.content || [])];
      if (first.totalPages > 1) {
        const rest = await Promise.all(
          Array.from({ length: Math.min(first.totalPages - 1, 5) }, (_, i) =>
            showtimeApiService
              .getShowtimes({
                cinemaId,
                fromDate: startDate,
                toDate: endDate,
                page: i + 1,
                size: 100,
              })
              .catch(() => null),
          ),
        );
        rest.forEach((p) => {
          if (p?.content) list.push(...p.content);
        });
      }
      return list.filter((s) => s.status !== "CANCELLED");
    } catch {
      return [];
    }
  };

  // Xếp lịch tự động xen kẽ các phim đã chọn trên từng phòng, tránh trùng suất đã có
  const handleGenerate = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!selectedCinemaId) {
      setErrorMsg("Vui lòng chọn rạp chiếu.");
      return;
    }
    if (rooms.length === 0) {
      setErrorMsg("Rạp chưa có phòng chiếu có sơ đồ ghế.");
      return;
    }
    if (!fromDate || !toDate || fromDate > toDate) {
      setErrorMsg("Khoảng ngày không hợp lệ.");
      return;
    }

    const startDayMins = parseTimeToMinutes(operatingStart);
    const endDayMins = parseTimeToMinutes(operatingEnd);
    if (startDayMins >= endDayMins) {
      setErrorMsg("Giờ bắt đầu phải nhỏ hơn giờ kết thúc.");
      return;
    }

    const chosenMovies = movies.filter((m) => selectedMovieIds.includes(m.id));
    if (chosenMovies.length === 0) {
      setErrorMsg("Vui lòng chọn ít nhất 1 phim.");
      return;
    }

    setGenerating(true);

    try {
      const existingShowtimes = await fetchExistingShowtimes(
        Number(selectedCinemaId),
        fromDate,
        toDate,
      );

      const occupiedMap = new Map<string, Array<{ start: number; end: number }>>();
      existingShowtimes.forEach((st) => {
        const sInfo = extractDateAndMinutes(st.startTime);
        const eInfo = extractDateAndMinutes(st.endTime);
        if (!sInfo) return;
        const endMins =
          eInfo && eInfo.date === sInfo.date ? eInfo.minutes : 24 * 60;
        const key = `${sInfo.date}_${st.roomId}`;
        const list = occupiedMap.get(key) || [];
        list.push({ start: sInfo.minutes, end: endMins });
        occupiedMap.set(key, list);
      });
      occupiedMap.forEach((list) => list.sort((a, b) => a.start - b.start));

      const now = new Date();
      const todayStr = toLocalDateString(now);
      const nowMins = now.getHours() * 60 + now.getMinutes();

      const generated: ProposedShowtime[] = [];

      for (const d of dateList) {
        if (d < todayStr) continue;

        const validMovies = chosenMovies.filter(
          (m) => (!m.releaseDate || d >= m.releaseDate) && (!m.endDate || d <= m.endDate),
        );
        if (validMovies.length === 0) continue;

        rooms.forEach((room, roomIdx) => {
          let curMins = startDayMins + (roomIdx % 2) * 15;
          if (d === todayStr) {
            const minToday = Math.ceil((nowMins + CLEANUP_BUFFER_MINS) / 5) * 5;
            curMins = Math.max(curMins, minToday);
          }

          const occupied = occupiedMap.get(`${d}_${room.id}`) || [];
          let slotIndex = 0;

          while (curMins < endDayMins) {
            const movie = validMovies[(slotIndex + roomIdx) % validMovies.length];
            const showDuration = movie.durationMinutes || 100;
            const finishMins = curMins + showDuration;

            if (finishMins > endDayMins || finishMins >= 24 * 60) {
              break;
            }

            const overlap = occupied.find(
              (o) => curMins < o.end && finishMins > o.start,
            );
            if (overlap) {
              curMins = Math.ceil((overlap.end + CLEANUP_BUFFER_MINS) / 5) * 5;
              continue;
            }

            generated.push({
              id: `${d}_R${room.id}_${curMins}`,
              movieId: movie.id,
              movieTitle: movie.title,
              moviePosterUrl: movie.posterUrl,
              durationMinutes: showDuration,
              roomId: room.id,
              roomName: room.name,
              date: d,
              startTime: formatMinutes(curMins),
              endTime: formatMinutes(finishMins),
              startDateTime: `${d}T${formatMinutes(curMins)}:00`,
              basePrice,
              isGoldenHour: curMins >= 18 * 60 && curMins <= 22 * 60,
              colorIdx: movie.id % MOVIE_COLOR_PALETTES.length,
            });

            slotIndex++;
            curMins = finishMins + CLEANUP_BUFFER_MINS;
          }
        });
      }

      setProposedShowtimes(generated);
      if (generated.length === 0) {
        setErrorMsg("Không có khung giờ trống phù hợp để tạo đề xuất.");
      } else {
        setSuccessMsg(`Đã tạo đề xuất ${generated.length} suất chiếu.`);
      }
    } catch (err) {
      setErrorMsg(getErrorMessage(err, "Không thể tạo đề xuất suất chiếu."));
    } finally {
      setGenerating(false);
    }
  };

  const handleRemoveSlot = (slotId: string) => {
    setProposedShowtimes((prev) => prev.filter((s) => s.id !== slotId));
  };

  const handleManualAddSlot = () => {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!selectedCinemaId) {
      setErrorMsg("Vui lòng chọn rạp chiếu.");
      return;
    }
    if (!manualRoomId || !manualMovieId || !manualDate || !manualStartTime) {
      setErrorMsg("Vui lòng chọn đầy đủ phòng, phim, ngày và giờ chiếu.");
      return;
    }

    const movie = movies.find((m) => m.id === manualMovieId);
    const room = rooms.find((r) => r.id === manualRoomId);
    if (!movie || !room) {
      setErrorMsg("Thông tin phim hoặc phòng không hợp lệ.");
      return;
    }

    if (movie.releaseDate && manualDate < movie.releaseDate) {
      setErrorMsg(`Phim "${movie.title}" khởi chiếu từ ${movie.releaseDate}.`);
      return;
    }
    if (movie.endDate && manualDate > movie.endDate) {
      setErrorMsg(`Phim "${movie.title}" đã ngừng chiếu sau ${movie.endDate}.`);
      return;
    }

    const startMins = parseTimeToMinutes(manualStartTime);
    const duration = movie.durationMinutes || 100;
    const finishMins = startMins + duration;
    if (finishMins >= 24 * 60) {
      setErrorMsg("Giờ kết thúc vượt quá 23:59.");
      return;
    }

    const conflictSlot = proposedShowtimes.find((s) => {
      if (s.roomId !== room.id || s.date !== manualDate) return false;
      const sStart = parseTimeToMinutes(s.startTime);
      const sEnd = parseTimeToMinutes(s.endTime);
      return startMins < sEnd && finishMins > sStart;
    });

    if (conflictSlot) {
      setErrorMsg(
        `Trùng giờ với suất "${conflictSlot.movieTitle}" (${conflictSlot.startTime} - ${conflictSlot.endTime}).`,
      );
      return;
    }

    const newSlot: ProposedShowtime = {
      id: `manual_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      movieId: movie.id,
      movieTitle: movie.title,
      moviePosterUrl: movie.posterUrl,
      durationMinutes: duration,
      roomId: room.id,
      roomName: room.name,
      date: manualDate,
      startTime: manualStartTime,
      endTime: formatMinutes(finishMins),
      startDateTime: `${manualDate}T${manualStartTime}:00`,
      basePrice: manualBasePrice,
      isGoldenHour: startMins >= 18 * 60 && startMins <= 22 * 60,
      colorIdx: movie.id % MOVIE_COLOR_PALETTES.length,
      format: manualFormat,
      language: manualLanguage,
    };

    setProposedShowtimes((prev) => [...prev, newSlot]);
    setSelectedDateTab(manualDate);
    if (manualDate < fromDate) setFromDate(manualDate);
    if (manualDate > toDate) setToDate(manualDate);

    const nextStartMins = finishMins + CLEANUP_BUFFER_MINS;
    if (nextStartMins < 24 * 60) {
      const roundedMins = Math.ceil(nextStartMins / 5) * 5;
      setManualStartTime(formatMinutes(roundedMins));
    }

    setSuccessMsg(`Đã thêm suất "${movie.title}" (${manualStartTime} - ${formatMinutes(finishMins)}).`);
  };

  const handleUpdateProposedSlot = (updated: ProposedShowtime) => {
    const updatedStart = parseTimeToMinutes(updated.startTime);
    const updatedEnd = parseTimeToMinutes(updated.endTime);

    const conflictSlot = proposedShowtimes.find((s) => {
      if (s.id === updated.id) return false;
      if (s.roomId !== updated.roomId || s.date !== updated.date) return false;
      const sStart = parseTimeToMinutes(s.startTime);
      const sEnd = parseTimeToMinutes(s.endTime);
      return updatedStart < sEnd && updatedEnd > sStart;
    });

    if (conflictSlot) {
      setErrorMsg(
        `Trùng giờ với suất "${conflictSlot.movieTitle}" (${conflictSlot.startTime} - ${conflictSlot.endTime}).`,
      );
      return;
    }

    setProposedShowtimes((prev) =>
      prev.map((s) => (s.id === updated.id ? updated : s)),
    );
    setEditingSlot(null);
    setErrorMsg(null);
    setSuccessMsg(`Đã cập nhật suất "${updated.movieTitle}".`);
  };

  const handleDeleteProposedSlot = (slotId: string) => {
    setProposedShowtimes((prev) => prev.filter((s) => s.id !== slotId));
    setEditingSlot(null);
    setSuccessMsg("Đã xóa suất chiếu.");
  };

  // Kiểm tra các suất bị trùng giờ trong cùng phòng
  const conflictingSlotIds = useMemo(() => {
    const ids = new Set<string>();
    for (let i = 0; i < proposedShowtimes.length; i++) {
      const a = proposedShowtimes[i];
      const aStart = parseTimeToMinutes(a.startTime);
      const aEnd = parseTimeToMinutes(a.endTime);
      for (let j = i + 1; j < proposedShowtimes.length; j++) {
        const b = proposedShowtimes[j];
        if (a.roomId === b.roomId && a.date === b.date) {
          const bStart = parseTimeToMinutes(b.startTime);
          const bEnd = parseTimeToMinutes(b.endTime);
          if (aStart < bEnd && aEnd > bStart) {
            ids.add(a.id);
            ids.add(b.id);
          }
        }
      }
    }
    return ids;
  }, [proposedShowtimes]);

  const handleSave = async () => {
    if (proposedShowtimes.length === 0) return;

    if (conflictingSlotIds.size > 0) {
      setErrorMsg("Có suất chiếu bị trùng giờ, vui lòng chỉnh lại trước khi lưu.");
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    setSaveProgress({ current: 0, total: proposedShowtimes.length });

    let successCount = 0;
    const successfulIds: string[] = [];
    const errors: string[] = [];

    for (let i = 0; i < proposedShowtimes.length; i++) {
      const item = proposedShowtimes[i];
      try {
        await showtimeApiService.create({
          movieId: item.movieId,
          roomId: item.roomId,
          startTime: item.startDateTime,
          basePrice: item.basePrice,
          status: "SCHEDULED",
        });
        successfulIds.push(item.id);
        successCount++;
      } catch (err) {
        errors.push(`${item.movieTitle} (${item.startTime}): ${getErrorMessage(err)}`);
      }
      setSaveProgress({ current: i + 1, total: proposedShowtimes.length });
    }

    setSaving(false);

    if (errors.length === 0) {
      onSuccess();
    } else {
      setProposedShowtimes((prev) => prev.filter((p) => !successfulIds.includes(p.id)));
      setErrorMsg(
        `Đã lưu ${successCount}/${proposedShowtimes.length} suất. Lỗi ${errors.length} suất: ${errors[0]}`,
      );
    }
  };

  const currentDayShowtimes = useMemo(() => {
    if (!activeDateTab) return proposedShowtimes;
    return proposedShowtimes.filter((s) => s.date === activeDateTab);
  }, [proposedShowtimes, activeDateTab]);

  const allFilteredSelected =
    filteredMovies.length > 0 &&
    filteredMovies.every((m) => selectedMovieIds.includes(m.id));

  return (
    <Dialog open={open} onClose={() => !saving && onClose()} fullWidth maxWidth="xl">
      <DialogTitle sx={{ p: 2, pb: 1.5, borderBottom: "1px solid", borderColor: "divider" }}>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              {creationMode === "auto" ? <Sparkles className="h-5 w-5" /> : <Pencil className="h-5 w-5" />}
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                {creationMode === "auto" ? "Tạo suất chiếu tự động" : "Tạo suất chiếu thủ công"}
              </h2>
              <p className="text-xs text-slate-500">
                {creationMode === "auto"
                  ? "Chọn phim, khoảng ngày và khung giờ để xếp lịch chiếu xen kẽ"
                  : "Thêm từng suất chiếu theo phòng, ngày và giờ chiếu"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex items-center rounded-lg bg-slate-100 p-0.5">
              <button
                type="button"
                onClick={() => setCreationMode("auto")}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  creationMode === "auto"
                    ? "bg-white text-indigo-600 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Tạo tự động
              </button>
              <button
                type="button"
                onClick={() => setCreationMode("manual")}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  creationMode === "manual"
                    ? "bg-white text-indigo-600 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <PlusCircle className="h-3.5 w-3.5" />
                Tạo thủ công
              </button>
            </div>

            <IconButton size="small" onClick={onClose} disabled={saving}>
              <X className="h-5 w-5" />
            </IconButton>
          </div>
        </div>
      </DialogTitle>

      <DialogContent sx={{ p: 0, display: "flex", flexDirection: "column", height: "78vh", minHeight: 620 }}>
        <div className="border-b border-slate-200 bg-slate-50/70 p-4">
          {creationMode === "auto" ? (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-6">
                <TextField
                  size="small"
                  type="date"
                  label="Từ ngày"
                  value={fromDate}
                  slotProps={{ inputLabel: { shrink: true } }}
                  onChange={(e) => setFromDate(e.target.value)}
                />

                <TextField
                  size="small"
                  type="date"
                  label="Đến ngày"
                  value={toDate}
                  slotProps={{ inputLabel: { shrink: true } }}
                  onChange={(e) => setToDate(e.target.value)}
                />

                <TextField
                  size="small"
                  type="time"
                  label="Giờ bắt đầu"
                  value={operatingStart}
                  slotProps={{ inputLabel: { shrink: true } }}
                  onChange={(e) => setOperatingStart(e.target.value)}
                />

                <TextField
                  size="small"
                  type="time"
                  label="Giờ kết thúc"
                  value={operatingEnd}
                  slotProps={{ inputLabel: { shrink: true } }}
                  onChange={(e) => setOperatingEnd(e.target.value)}
                />

                <TextField
                  select
                  size="small"
                  label="Chọn Rạp"
                  value={selectedCinemaId}
                  onChange={(e) => {
                    const val = e.target.value === "" ? "" : Number(e.target.value);
                    setSelectedCinemaId(val);
                    setRooms([]);
                    setProposedShowtimes([]);
                  }}
                >
                  {cinemas.map((c) => (
                    <MenuItem key={c.id} value={c.id}>
                      {c.name}
                    </MenuItem>
                  ))}
                </TextField>

                <TextField
                  size="small"
                  type="number"
                  label="Giá vé cơ bản (đ)"
                  value={basePrice}
                  slotProps={{ htmlInput: { step: 5000, min: 10000 } }}
                  onChange={(e) => setBasePrice(Number(e.target.value))}
                />
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-3">
                <span className="text-xs text-slate-500">
                  Các phim đã chọn sẽ được xếp xen kẽ giữa các suất, tự động cách nhau 15 phút dọn phòng.
                </span>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outlined"
                    color="primary"
                    startIcon={generating ? <CircularProgress size={16} /> : <Sparkles className="h-4 w-4" />}
                    onClick={handleGenerate}
                    disabled={generating || saving || loadingInitial}
                    sx={{ height: 36, px: 2 }}
                  >
                    Tạo đề xuất
                  </Button>

                  <Button
                    variant="contained"
                    color="success"
                    startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <Check className="h-4 w-4" />}
                    onClick={handleSave}
                    disabled={saving || proposedShowtimes.length === 0 || conflictingSlotIds.size > 0}
                    sx={{ height: 36, px: 2.5 }}
                  >
                    {saving && saveProgress
                      ? `Đang lưu (${saveProgress.current}/${saveProgress.total})...`
                      : `Lưu (${proposedShowtimes.length} suất)`}
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7 items-end">
                <TextField
                  select
                  size="small"
                  label="Chọn Rạp"
                  value={selectedCinemaId}
                  onChange={(e) => {
                    const val = e.target.value === "" ? "" : Number(e.target.value);
                    setSelectedCinemaId(val);
                    setRooms([]);
                  }}
                >
                  {cinemas.map((c) => (
                    <MenuItem key={c.id} value={c.id}>
                      {c.name}
                    </MenuItem>
                  ))}
                </TextField>

                <TextField
                  select
                  size="small"
                  label="Chọn Phòng"
                  value={manualRoomId}
                  onChange={(e) => setManualRoomId(Number(e.target.value))}
                >
                  {rooms.map((r) => (
                    <MenuItem key={r.id} value={r.id}>
                      {r.name} ({r.totalSeats} ghế)
                    </MenuItem>
                  ))}
                </TextField>

                <TextField
                  select
                  size="small"
                  label="Chọn Phim"
                  value={manualMovieId}
                  onChange={(e) => setManualMovieId(Number(e.target.value))}
                >
                  {movies.map((m) => (
                    <MenuItem key={m.id} value={m.id}>
                      {m.title} ({m.durationMinutes}p)
                    </MenuItem>
                  ))}
                </TextField>

                <TextField
                  size="small"
                  type="date"
                  label="Ngày chiếu"
                  value={manualDate}
                  slotProps={{ inputLabel: { shrink: true } }}
                  onChange={(e) => setManualDate(e.target.value)}
                />

                <TextField
                  size="small"
                  type="time"
                  label="Giờ bắt đầu"
                  value={manualStartTime}
                  slotProps={{ inputLabel: { shrink: true } }}
                  onChange={(e) => setManualStartTime(e.target.value)}
                />

                <TextField
                  size="small"
                  type="number"
                  label="Giá vé (đ)"
                  value={manualBasePrice}
                  slotProps={{ htmlInput: { step: 5000, min: 10000 } }}
                  onChange={(e) => setManualBasePrice(Number(e.target.value))}
                />

                <TextField
                  select
                  size="small"
                  label="Định dạng"
                  value={manualFormat}
                  onChange={(e) => setManualFormat(e.target.value)}
                >
                  <MenuItem value="2D">2D</MenuItem>
                  <MenuItem value="3D">3D</MenuItem>
                  <MenuItem value="IMAX">IMAX</MenuItem>
                </TextField>

                <TextField
                  select
                  size="small"
                  label="Ngôn ngữ"
                  value={manualLanguage}
                  onChange={(e) => setManualLanguage(e.target.value)}
                >
                  <MenuItem value="Phụ đề Tiếng Việt">Phụ đề Tiếng Việt</MenuItem>
                  <MenuItem value="Lồng tiếng Tiếng Việt">Lồng tiếng Tiếng Việt</MenuItem>
                  <MenuItem value="Bản gốc">Bản gốc</MenuItem>
                </TextField>

                <Button
                  variant="contained"
                  color="primary"
                  startIcon={<Plus className="h-4 w-4" />}
                  onClick={handleManualAddSlot}
                  sx={{ height: 40 }}
                >
                  Thêm vào lịch
                </Button>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-3">
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-500">
                    Đang có <strong className="text-indigo-600">{proposedShowtimes.length}</strong> suất chiếu trong danh sách.
                  </span>
                  {proposedShowtimes.length > 0 && (
                    <Button
                      size="small"
                      color="inherit"
                      variant="text"
                      sx={{ fontSize: 11, p: 0.5 }}
                      onClick={() => setProposedShowtimes([])}
                    >
                      Xóa tất cả
                    </Button>
                  )}
                </div>

                <Button
                  variant="contained"
                  color="success"
                  startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <Check className="h-4 w-4" />}
                  onClick={handleSave}
                  disabled={saving || proposedShowtimes.length === 0 || conflictingSlotIds.size > 0}
                  sx={{ height: 36, px: 2.5 }}
                >
                  {saving && saveProgress
                    ? `Đang lưu (${saveProgress.current}/${saveProgress.total})...`
                    : `Lưu (${proposedShowtimes.length} suất)`}
                </Button>
              </div>
            </>
          )}
        </div>

        {errorMsg && (
          <div className="p-3 pb-0">
            <Alert severity="error" icon={false} onClose={() => setErrorMsg(null)}>
              {errorMsg}
            </Alert>
          </div>
        )}
        {successMsg && !errorMsg && (
          <div className="p-3 pb-0">
            <Alert severity="success" icon={false} onClose={() => setSuccessMsg(null)}>
              {successMsg}
            </Alert>
          </div>
        )}

        <div className="flex flex-1 overflow-hidden">
          <div className="flex w-80 shrink-0 flex-col border-r border-slate-200 bg-white">
            <div className="border-b border-slate-100 p-3">
              <div className="flex items-center justify-between pb-2">
                <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <Film className="h-3.5 w-3.5" />
                  Chọn phim xếp lịch
                </span>
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-600">
                  Đã chọn {selectedMovieIds.length}
                </span>
              </div>

              <TextField
                size="small"
                fullWidth
                placeholder="Tìm phim..."
                value={movieSearch}
                onChange={(e) => setMovieSearch(e.target.value)}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <Search className="h-4 w-4 text-slate-400" />
                      </InputAdornment>
                    ),
                  },
                }}
              />

              <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                <Button
                  size="small"
                  variant="text"
                  sx={{ fontSize: 11, p: 0, minWidth: 0 }}
                  startIcon={
                    allFilteredSelected ? (
                      <CheckSquare className="h-3.5 w-3.5" />
                    ) : (
                      <Square className="h-3.5 w-3.5" />
                    )
                  }
                  onClick={handleSelectAllMovies}
                >
                  {allFilteredSelected ? "Bỏ chọn tất cả" : "Chọn tất cả"}
                </Button>
                <span>{filteredMovies.length} phim</span>
              </div>
            </div>

            <div className="flex-1 divide-y divide-slate-100 overflow-y-auto p-1.5">
              {filteredMovies.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">Không tìm thấy phim phù hợp</div>
              ) : (
                filteredMovies.map((movie) => {
                  const isChecked = selectedMovieIds.includes(movie.id);
                  return (
                    <div
                      key={movie.id}
                      onClick={() => toggleMovieSelection(movie.id)}
                      className={`flex cursor-pointer items-center gap-2.5 rounded-lg p-2 transition hover:bg-slate-50 ${
                        isChecked ? "bg-indigo-50/50" : ""
                      }`}
                    >
                      <Checkbox
                        size="small"
                        checked={isChecked}
                        sx={{ p: 0.5 }}
                        onClick={(e) => e.stopPropagation()}
                        onChange={() => toggleMovieSelection(movie.id)}
                      />
                      <div className="flex h-12 w-8 shrink-0 items-center justify-center overflow-hidden rounded bg-slate-200">
                        {movie.posterUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={movie.posterUrl}
                            alt={movie.title}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <Film className="h-4 w-4 text-slate-400" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-slate-800">{movie.title}</p>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                          <Clock className="h-3 w-3 text-slate-400" />
                          <span>{movie.durationMinutes} phút</span>
                          {movie.categories.length > 0 && (
                            <>
                              <span>•</span>
                              <span className="truncate">
                                {movie.categories.map((c) => c.name).join(", ")}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="flex flex-1 flex-col overflow-hidden bg-slate-50/40">
            {dateList.length > 0 && (
              <div className="flex items-center gap-2 border-b border-slate-200 bg-white px-4 py-2 overflow-x-auto">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 whitespace-nowrap">
                  Ngày chiếu:
                </span>
                {dateList.map((d) => {
                  const [y, m, dayNum] = d.split("-").map(Number);
                  const dt = new Date(y, m - 1, dayNum);
                  const weekdayStr = WEEKDAY[dt.getDay()];
                  const active = activeDateTab === d;
                  const daySlotsCount = proposedShowtimes.filter((s) => s.date === d).length;

                  return (
                    <button
                      key={d}
                      onClick={() => setSelectedDateTab(d)}
                      className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition whitespace-nowrap ${
                        active
                          ? "bg-indigo-600 text-white shadow-sm"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                      }`}
                    >
                      <CalendarDays className="h-3.5 w-3.5" />
                      <span>
                        {weekdayStr}, {String(dayNum).padStart(2, "0")}/{String(m).padStart(2, "0")}
                      </span>
                      {daySlotsCount > 0 && (
                        <span
                          className={`ml-1 rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                            active ? "bg-white/20 text-white" : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          {daySlotsCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-4">
              {conflictingSlotIds.size > 0 && (
                <div className="mb-4 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                  Có {conflictingSlotIds.size} suất chiếu bị trùng giờ trong cùng phòng. Vui lòng chỉnh sửa hoặc xóa trước khi lưu.
                </div>
              )}

              {proposedShowtimes.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center p-8 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-500">
                    <Sparkles className="h-8 w-8" />
                  </div>
                  <h3 className="mt-3 text-base font-semibold text-slate-700">Chưa có đề xuất suất chiếu</h3>
                  <p className="mt-1 max-w-md text-xs text-slate-500">
                    Chọn các bộ phim ở cột bên trái, thiết lập ngày & khung giờ phía trên rồi nhấn{" "}
                    <strong>Tạo đề xuất</strong>.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {rooms.map((room) => {
                    const roomSlots = currentDayShowtimes.filter((s) => s.roomId === room.id);
                    return (
                      <div key={room.id} className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-800">{room.name}</span>
                            <span className="text-xs text-slate-400">
                              ({room.totalSeats} ghế · {roomSlots.length} suất chiếu)
                            </span>
                          </div>
                        </div>

                        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                          {roomSlots.length === 0 ? (
                            <div className="col-span-full py-4 text-center text-xs text-slate-400">
                              Không có suất chiếu trong ngày này
                            </div>
                          ) : (
                            roomSlots.map((slot) => {
                              const palette = MOVIE_COLOR_PALETTES[slot.colorIdx];
                              const isConflict = conflictingSlotIds.has(slot.id);
                              return (
                                <div
                                  key={slot.id}
                                  onClick={() => setEditingSlot(slot)}
                                  className={`group relative flex cursor-pointer flex-col justify-between rounded-lg border p-2.5 transition hover:shadow-md hover:scale-[1.01] ${
                                    isConflict
                                      ? "border-2 border-rose-500 bg-rose-50/90 shadow-sm"
                                      : palette.bg
                                  }`}
                                >
                                  <div>
                                    {isConflict && (
                                      <div className="mb-1.5 rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                        Trùng giờ chiếu
                                      </div>
                                    )}
                                    <div className="flex items-start justify-between gap-1">
                                      <p className="truncate text-xs font-bold text-slate-800">{slot.movieTitle}</p>
                                      <div className="flex items-center gap-0.5">
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setEditingSlot(slot);
                                          }}
                                          className="rounded p-0.5 text-slate-400 hover:bg-slate-200/60 hover:text-indigo-600"
                                          title="Chỉnh sửa suất này"
                                        >
                                          <Pencil className="h-3 w-3" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleRemoveSlot(slot.id);
                                          }}
                                          className="rounded p-0.5 text-slate-400 hover:bg-slate-200/60 hover:text-rose-500"
                                          title="Xóa suất này"
                                        >
                                          <X className="h-3.5 w-3.5" />
                                        </button>
                                      </div>
                                    </div>
                                    <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold">
                                      <Clock className="h-3 w-3 text-slate-500" />
                                      <span className={isConflict ? "text-rose-700 font-bold" : ""}>
                                        {slot.startTime} – {slot.endTime}
                                      </span>
                                      <span className="text-[11px] font-normal text-slate-500">
                                        ({slot.durationMinutes}p)
                                      </span>
                                    </div>
                                  </div>

                                  <div className="mt-2 flex items-center justify-between border-t border-slate-200/50 pt-1.5 text-[11px]">
                                    <span className="font-medium text-slate-600">
                                      {slot.basePrice.toLocaleString("vi-VN")} đ
                                    </span>
                                    {slot.format && (
                                      <span className="rounded bg-slate-200/80 px-1 py-0.2 text-[10px] font-semibold text-slate-700">
                                        {slot.format}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 1.5, borderTop: "1px solid", borderColor: "divider" }}>
        <div className="flex w-full items-center justify-between">
          <span className="text-xs text-slate-500">
            Tổng cộng: <strong>{proposedShowtimes.length}</strong> suất chiếu đề xuất
            {conflictingSlotIds.size > 0 && (
              <span className="ml-2 font-bold text-rose-600">
                (Có {conflictingSlotIds.size} suất trùng giờ)
              </span>
            )}
          </span>
          <div className="flex items-center gap-2">
            <Button onClick={onClose} disabled={saving} color="inherit">
              Đóng
            </Button>
            <Button
              variant="contained"
              color="primary"
              onClick={handleSave}
              disabled={saving || proposedShowtimes.length === 0 || conflictingSlotIds.size > 0}
            >
              {saving ? "Đang lưu..." : `Lưu tất cả (${proposedShowtimes.length} suất)`}
            </Button>
          </div>
        </div>
      </DialogActions>

      <EditProposedSlotDialog
        key={editingSlot ? editingSlot.id : "closed"}
        open={Boolean(editingSlot)}
        slot={editingSlot}
        movies={movies}
        rooms={rooms}
        existingSlots={proposedShowtimes}
        onClose={() => setEditingSlot(null)}
        onSave={handleUpdateProposedSlot}
        onDelete={handleDeleteProposedSlot}
      />
    </Dialog>
  );
}
