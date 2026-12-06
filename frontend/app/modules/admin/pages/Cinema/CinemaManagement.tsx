"use client";

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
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
import {
  Armchair,
  Building2,
  ExternalLink,
  MapPin,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import Link from "next/link";
import React, { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/apiClient";
import {
  cinemaApiService,
  type Cinema,
  type CinemaStatus,
  CINEMA_STATUS_LABEL,
} from "@/services/cinemaApi";
import { roomApiService, type Room } from "@/services/roomApi";
import CinemaModal from "./components/CinemaModal";

const STATUS_COLOR: Record<CinemaStatus, "success" | "default"> = {
  ACTIVE: "success",
  INACTIVE: "default",
};

export default function CinemaManagement() {
  const [cinemas, setCinemas] = useState<Cinema[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);

  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | CinemaStatus>("ALL");

  const [modalCinema, setModalCinema] = useState<Cinema | "new" | null>(null);

  const [deletingCinema, setDeletingCinema] = useState<Cinema | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [convertingToInactive, setConvertingToInactive] = useState(false);

  useEffect(() => {
    let ignore = false;
    Promise.resolve().then(() => {
      if (!ignore) setLoading(true);
    });

    Promise.all([
      cinemaApiService.getAll(),
      roomApiService.getAll().catch(() => []),
    ])
      .then(([cinemaList, roomList]) => {
        if (ignore) return;
        setCinemas(cinemaList);
        setRooms(roomList);
        setError(null);
      })
      .catch((err) => {
        if (!ignore) setError(getErrorMessage(err, "Không thể tải danh sách cụm rạp"));
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [reloadCount]);

  const roomCountByCinemaId = useMemo(() => {
    const map = new Map<number, number>();
    for (const r of rooms) {
      map.set(r.cinemaId, (map.get(r.cinemaId) || 0) + 1);
    }
    return map;
  }, [rooms]);

  const filteredCinemas = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return cinemas.filter((c) => {
      const matchKeyword =
        !q ||
        c.name.toLowerCase().includes(q) ||
        (c.city && c.city.toLowerCase().includes(q)) ||
        c.address.toLowerCase().includes(q) ||
        (c.hotline && c.hotline.toLowerCase().includes(q));

      const matchStatus = statusFilter === "ALL" || c.status === statusFilter;

      return matchKeyword && matchStatus;
    });
  }, [cinemas, keyword, statusFilter]);

  const handleDeleteConfirm = async () => {
    if (!deletingCinema) return;
    setDeleting(true);
    setDeleteError(null);

    try {
      await cinemaApiService.delete(deletingCinema.id);
      toast.success(`Đã xóa rạp "${deletingCinema.name}" thành công`);
      setDeletingCinema(null);
      setReloadCount((n) => n + 1);
    } catch (err) {
      const msg = getErrorMessage(err, "Không thể xóa rạp");
      setDeleteError(msg);
    } finally {
      setDeleting(false);
    }
  };

  const handleSwitchToInactive = async () => {
    if (!deletingCinema) return;
    setConvertingToInactive(true);
    try {
      await cinemaApiService.update(deletingCinema.id, {
        name: deletingCinema.name,
        address: deletingCinema.address,
        city: deletingCinema.city,
        hotline: deletingCinema.hotline,
        status: "INACTIVE",
      });
      toast.success(`Đã chuyển rạp "${deletingCinema.name}" sang trạng thái Ngừng hoạt động`);
      setDeletingCinema(null);
      setDeleteError(null);
      setReloadCount((n) => n + 1);
    } catch (err) {
      toast.error(getErrorMessage(err, "Không thể cập nhật trạng thái rạp"));
    } finally {
      setConvertingToInactive(false);
    }
  };

  return (
    <div className="space-y-5 p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 shadow-xs">
            <Building2 className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Quản lý Cụm Rạp Chiếu</h1>
            <p className="text-sm text-slate-500">
              Quản lý danh sách địa điểm cụm rạp, thông tin liên hệ và số lượng phòng chiếu
            </p>
          </div>
        </div>

        <Button
          variant="contained"
          color="primary"
          startIcon={<Plus className="h-4 w-4" />}
          onClick={() => setModalCinema("new")}
          sx={{ height: 40, px: 2.5 }}
        >
          Thêm cụm rạp
        </Button>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 items-center gap-3">
          <TextField
            size="small"
            placeholder="Tìm theo tên rạp, địa chỉ, thành phố..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            sx={{ maxWidth: 380, flex: 1 }}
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

          <TextField
            select
            size="small"
            label="Trạng thái"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "ALL" | CinemaStatus)}
            sx={{ width: 180 }}
          >
            <MenuItem value="ALL">Tất cả trạng thái</MenuItem>
            <MenuItem value="ACTIVE">Đang hoạt động</MenuItem>
            <MenuItem value="INACTIVE">Ngừng hoạt động</MenuItem>
          </TextField>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">
            Tổng cộng: <strong className="text-slate-800">{filteredCinemas.length}</strong> rạp
          </span>
          <Tooltip title="Tải lại danh sách">
            <IconButton size="small" onClick={() => setReloadCount((n) => n + 1)}>
              <RefreshCw className="h-4 w-4 text-slate-500" />
            </IconButton>
          </Tooltip>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        {error ? (
          <div className="p-4">
            <Alert
              severity="error"
              action={
                <Button color="inherit" size="small" onClick={() => setReloadCount((n) => n + 1)}>
                  Thử lại
                </Button>
              }
            >
              {error}
            </Alert>
          </div>
        ) : (
          <TableContainer>
            <Table size="small" sx={{ minWidth: 800 }}>
              <TableHead>
                <TableRow sx={{ bgcolor: "slate.50" }}>
                  <TableCell sx={{ fontWeight: 600, color: "text.secondary", py: 1.5 }}>
                    Tên Cụm Rạp
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, color: "text.secondary" }}>
                    Địa chỉ & Thành phố
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, color: "text.secondary", textAlign: "center" }}>
                    Số phòng chiếu
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, color: "text.secondary", textAlign: "center" }}>
                    Trạng thái
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, color: "text.secondary", textAlign: "right" }}>
                    Hành động
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  Array.from({ length: 4 }, (_, i) => (
                    <TableRow key={i}>
                      <TableCell>
                        <Skeleton width="60%" height={24} />
                        <Skeleton width="40%" height={16} />
                      </TableCell>
                      <TableCell>
                        <Skeleton width="80%" height={20} />
                        <Skeleton width="50%" height={16} />
                      </TableCell>
                      <TableCell align="center">
                        <Skeleton width={40} height={24} sx={{ mx: "auto" }} />
                      </TableCell>
                      <TableCell align="center">
                        <Skeleton width={70} height={24} sx={{ mx: "auto" }} />
                      </TableCell>
                      <TableCell align="right">
                        <Skeleton width={60} height={28} sx={{ ml: "auto" }} />
                      </TableCell>
                    </TableRow>
                  ))
                ) : filteredCinemas.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} sx={{ py: 8, textAlign: "center" }}>
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Building2 className="h-10 w-10 text-slate-300" />
                        <p className="font-semibold text-slate-700">
                          {keyword || statusFilter !== "ALL"
                            ? "Không tìm thấy cụm rạp phù hợp"
                            : "Chưa có cụm rạp nào trong hệ thống"}
                        </p>
                        <p className="text-xs text-slate-500">
                          {keyword || statusFilter !== "ALL"
                            ? "Thử thay đổi từ khóa hoặc điều kiện lọc."
                            : "Bấm “Thêm cụm rạp” để bắt đầu thêm địa điểm chiếu phim."}
                        </p>
                        {keyword || statusFilter !== "ALL" ? (
                          <Button
                            size="small"
                            onClick={() => {
                              setKeyword("");
                              setStatusFilter("ALL");
                            }}
                            sx={{ mt: 1 }}
                          >
                            Xóa bộ lọc
                          </Button>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredCinemas.map((c) => {
                    const roomCount = roomCountByCinemaId.get(c.id) || 0;
                    return (
                      <TableRow key={c.id} hover>
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50/70 text-indigo-600">
                              <Building2 className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-800">{c.name}</p>
                              {c.hotline ? (
                                <p className="flex items-center gap-1 text-xs text-slate-500">
                                  <Phone className="h-3 w-3 text-slate-400" />
                                  <span>{c.hotline}</span>
                                </p>
                              ) : (
                                <p className="text-xs text-slate-400">ID: #{c.id}</p>
                              )}
                            </div>
                          </div>
                        </TableCell>

                        <TableCell>
                          <div className="space-y-0.5">
                            <p className="text-xs font-medium text-slate-800">
                              {c.city || "Chưa cập nhật thành phố"}
                            </p>
                            <p className="flex items-center gap-1 text-xs text-slate-500">
                              <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
                              <span className="truncate max-w-md">{c.address}</span>
                            </p>
                          </div>
                        </TableCell>

                        <TableCell align="center">
                          <Tooltip title="Xem danh sách phòng chiếu của rạp này">
                            <Link
                              href={`/admin/rooms`}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 transition"
                            >
                              <Armchair className="h-3.5 w-3.5" />
                              <span>{roomCount} phòng</span>
                              <ExternalLink className="h-2.5 w-2.5 opacity-60" />
                            </Link>
                          </Tooltip>
                        </TableCell>

                        <TableCell align="center">
                          <Chip
                            label={CINEMA_STATUS_LABEL[c.status]}
                            color={STATUS_COLOR[c.status]}
                            variant={c.status === "ACTIVE" ? "filled" : "outlined"}
                            size="small"
                            sx={{ height: 22, fontSize: 11, fontWeight: 600 }}
                          />
                        </TableCell>

                        <TableCell align="right">
                          <div className="flex items-center justify-end gap-1">
                            <Tooltip title="Chỉnh sửa thông tin rạp">
                              <IconButton
                                size="small"
                                color="primary"
                                onClick={() => setModalCinema(c)}
                              >
                                <Pencil className="h-4 w-4" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Xóa cụm rạp">
                              <IconButton
                                size="small"
                                color="error"
                                onClick={() => {
                                  setDeleteError(null);
                                  setDeletingCinema(c);
                                }}
                              >
                                <Trash2 className="h-4 w-4" />
                              </IconButton>
                            </Tooltip>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </div>

      <CinemaModal
        key={modalCinema ? (modalCinema === "new" ? "new" : String(modalCinema.id)) : "closed"}
        open={Boolean(modalCinema)}
        cinema={modalCinema}
        onClose={() => setModalCinema(null)}
        onSuccess={() => {
          setModalCinema(null);
          setReloadCount((n) => n + 1);
        }}
      />

      <Dialog
        open={Boolean(deletingCinema)}
        onClose={() => !deleting && setDeletingCinema(null)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ pb: 1, color: "error.main", fontWeight: "bold" }}>
          <div className="flex items-center gap-2">
            <TriangleAlert className="h-5 w-5 text-rose-600" />
            <span>Xác nhận xóa cụm rạp</span>
          </div>
        </DialogTitle>

        <DialogContent sx={{ pt: 1 }}>
          {deleteError ? (
            <div className="space-y-3">
              <Alert severity="error">
                <strong>Không thể xóa rạp:</strong>
                <p className="mt-1 text-xs">{deleteError}</p>
              </Alert>

              <div className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900 border border-amber-200">
                <p className="font-semibold">💡 Hướng xử lý đề xuất:</p>
                <p className="mt-1">
                  Rạp đang có phòng chiếu trực thuộc nên không thể xóa cứng khỏi database. Bạn có
                  thể chuyển trạng thái sang <strong>Ngừng hoạt động (INACTIVE)</strong> để rạp
                  không xuất hiện ở phía khách hàng đặt vé.
                </p>
                <div className="mt-2.5">
                  <Button
                    size="small"
                    variant="contained"
                    color="warning"
                    disabled={convertingToInactive}
                    onClick={handleSwitchToInactive}
                    sx={{ fontSize: 11 }}
                  >
                    {convertingToInactive ? "Đang xử lý..." : "Chuyển sang Ngừng hoạt động (INACTIVE)"}
                  </Button>
                </div>
              </div>
            </div>
          ) : deletingCinema ? (
            <div className="space-y-2 text-sm text-slate-700">
              <p>
                Bạn có chắc chắn muốn xóa cụm rạp{" "}
                <strong className="text-slate-900">{deletingCinema.name}</strong> không?
              </p>
              <p className="text-xs text-slate-500">
                Địa chỉ: {deletingCinema.address} ({deletingCinema.city || "—"})
              </p>
              <p className="text-xs font-medium text-rose-600">
                Lưu ý: Nếu rạp đã có phòng chiếu hoặc dữ liệu liên quan, hệ thống sẽ chặn xóa để đảm
                bảo toàn vẹn dữ liệu.
              </p>
            </div>
          ) : null}
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button
            variant="outlined"
            color="inherit"
            onClick={() => {
              setDeletingCinema(null);
              setDeleteError(null);
            }}
            disabled={deleting || convertingToInactive}
          >
            Đóng
          </Button>
          {!deleteError && (
            <Button
              variant="contained"
              color="error"
              onClick={handleDeleteConfirm}
              disabled={deleting}
            >
              {deleting ? "Đang xóa..." : "Xác nhận xóa"}
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </div>
  );
}
