"use client";

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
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
  Eye,
  FilterX,
  RefreshCw,
  Search,
  Ticket,
} from "lucide-react";
import React, { useEffect, useState } from "react";
import Pagination from "@/app/modules/admin/components/Pagination";
import { getErrorMessage, type PageResponse } from "@/lib/apiClient";
import {
  bookingApiService,
  type AdminBooking,
  type AdminBookingFilterParams,
  type BookingStatus,
  BOOKING_STATUS_BADGE,
} from "@/services/bookingApi";
import { cinemaApiService, type Cinema } from "@/services/cinemaApi";
import BookingDetailModal from "./components/BookingDetailModal";

const PAGE_SIZE = 10;
const SEARCH_DELAY_MS = 400;

export default function BookingManagement() {
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [page, setPage] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | BookingStatus>("ALL");
  const [cinemaFilter, setCinemaFilter] = useState<number | "ALL">("ALL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [cinemas, setCinemas] = useState<Cinema[]>([]);

  const [selectedBooking, setSelectedBooking] = useState<AdminBooking | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(0);
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    cinemaApiService
      .getAll()
      .then(setCinemas)
      .catch(() => setCinemas([]));
  }, []);

  useEffect(() => {
    let ignore = false;

    Promise.resolve().then(() => {
      if (!ignore) {
        setLoading(true);
        setError(null);
      }
    });

    const params: AdminBookingFilterParams = {
      page,
      size: PAGE_SIZE,
    };

    if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
    if (statusFilter !== "ALL") params.status = statusFilter;
    if (cinemaFilter !== "ALL") params.cinemaId = cinemaFilter;
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;

    bookingApiService
      .getAll(params)
      .then((res: PageResponse<AdminBooking>) => {
        if (!ignore) {
          setBookings(res.content || []);
          setTotalPages(res.totalPages || 0);
          setTotalElements(res.totalElements || 0);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError(getErrorMessage(err, "Không thể tải danh sách đơn đặt vé"));
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [page, debouncedSearch, statusFilter, cinemaFilter, startDate, endDate, reloadKey]);

  const handleResetFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setStatusFilter("ALL");
    setCinemaFilter("ALL");
    setStartDate("");
    setEndDate("");
    setPage(0);
  };

  const handleOpenDetail = (item: AdminBooking) => {
    setSelectedBooking(item);
    setModalOpen(true);
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(val);
  };

  const formatDateTime = (isoStr?: string | null) => {
    if (!isoStr) return "--";
    try {
      const d = new Date(isoStr);
      return d.toLocaleString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    } catch {
      return isoStr;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Quản lý Đơn đặt vé
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Tra cứu đơn hàng, theo dõi trạng thái thanh toán và thông tin khách đặt vé trên toàn hệ thống.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outlined"
            onClick={() => setReloadKey((k) => k + 1)}
            startIcon={<RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />}
            sx={{
              textTransform: "none",
              borderRadius: "10px",
              borderColor: "#e5e7eb",
              color: "#374151",
              "&:hover": { borderColor: "#d1d5db", bgcolor: "#f9fafb" },
            }}
          >
            Làm mới
          </Button>
        </div>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <TextField
              size="small"
              fullWidth
              placeholder="Tìm theo mã đơn, tên, email hoặc SĐT..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search className="h-4 w-4 text-gray-400" />
                    </InputAdornment>
                  ),
                },
              }}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: "10px",
                  bgcolor: "#f9fafb",
                },
              }}
            />
          </div>

          <div>
            <TextField
              select
              size="small"
              fullWidth
              label="Trạng thái"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as "ALL" | BookingStatus);
                setPage(0);
              }}
              sx={{ "& .MuiOutlinedInput-root": { borderRadius: "10px" } }}
            >
              <MenuItem value="ALL">Tất cả trạng thái</MenuItem>
              <MenuItem value="PAID">Đã thanh toán (PAID)</MenuItem>
              <MenuItem value="PENDING">Chờ thanh toán (PENDING)</MenuItem>
              <MenuItem value="EXPIRED">Đã hết hạn (EXPIRED)</MenuItem>
              <MenuItem value="CANCELLED">Đã hủy (CANCELLED)</MenuItem>
            </TextField>
          </div>

          <div>
            <TextField
              select
              size="small"
              fullWidth
              label="Cụm rạp"
              value={cinemaFilter}
              onChange={(e) => {
                const val = e.target.value;
                setCinemaFilter(val === "ALL" ? "ALL" : Number(val));
                setPage(0);
              }}
              sx={{ "& .MuiOutlinedInput-root": { borderRadius: "10px" } }}
            >
              <MenuItem value="ALL">Tất cả rạp</MenuItem>
              {cinemas.map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  {c.name}
                </MenuItem>
              ))}
            </TextField>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="text"
              color="inherit"
              onClick={handleResetFilters}
              startIcon={<FilterX className="h-4 w-4 text-gray-500" />}
              sx={{ textTransform: "none", color: "#6b7280" }}
            >
              Đặt lại lọc
            </Button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-gray-100 pt-3 text-xs text-gray-500">
          <span className="font-semibold text-gray-700">Thời gian tạo đơn:</span>
          <div className="flex items-center gap-2">
            <span>Từ:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(0);
              }}
              className="rounded-lg border border-gray-300 px-2.5 py-1 text-xs text-gray-700 focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-2">
            <span>Đến:</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(0);
              }}
              className="rounded-lg border border-gray-300 px-2.5 py-1 text-xs text-gray-700 focus:border-indigo-500 focus:outline-none"
            />
          </div>
          {(startDate || endDate) && (
            <button
              type="button"
              onClick={() => {
                setStartDate("");
                setEndDate("");
                setPage(0);
              }}
              className="text-xs font-semibold text-indigo-600 hover:underline"
            >
              Xóa ngày
            </button>
          )}
        </div>
      </div>

      {error && (
        <Alert
          severity="error"
          sx={{ borderRadius: "12px" }}
          action={
            <Button color="inherit" size="small" onClick={() => setReloadKey((k) => k + 1)}>
              Thử lại
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <TableContainer>
          <Table sx={{ minWidth: 850 }}>
            <TableHead className="bg-gray-50/80">
              <TableRow>
                <TableCell sx={{ fontWeight: 600, fontSize: "0.8125rem", color: "#4b5563" }}>
                  MÃ ĐƠN
                </TableCell>
                <TableCell sx={{ fontWeight: 600, fontSize: "0.8125rem", color: "#4b5563" }}>
                  KHÁCH HÀNG
                </TableCell>
                <TableCell sx={{ fontWeight: 600, fontSize: "0.8125rem", color: "#4b5563" }}>
                  PHIM & SUẤT CHIẾU
                </TableCell>
                <TableCell sx={{ fontWeight: 600, fontSize: "0.8125rem", color: "#4b5563" }}>
                  GHẾ ĐẶT
                </TableCell>
                <TableCell sx={{ fontWeight: 600, fontSize: "0.8125rem", color: "#4b5563" }}>
                  TỔNG TIỀN
                </TableCell>
                <TableCell sx={{ fontWeight: 600, fontSize: "0.8125rem", color: "#4b5563" }}>
                  TRẠNG THÁI
                </TableCell>
                <TableCell sx={{ fontWeight: 600, fontSize: "0.8125rem", color: "#4b5563" }}>
                  NGÀY ĐẶT
                </TableCell>
                <TableCell
                  align="center"
                  sx={{ fontWeight: 600, fontSize: "0.8125rem", color: "#4b5563" }}
                >
                  CHI TIẾT
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton width={90} /></TableCell>
                    <TableCell><Skeleton width={140} /><Skeleton width={100} height={16} /></TableCell>
                    <TableCell><Skeleton width={180} /><Skeleton width={120} height={16} /></TableCell>
                    <TableCell><Skeleton width={60} /></TableCell>
                    <TableCell><Skeleton width={80} /></TableCell>
                    <TableCell><Skeleton width={90} /></TableCell>
                    <TableCell><Skeleton width={110} /></TableCell>
                    <TableCell align="center"><Skeleton variant="circular" width={28} height={28} /></TableCell>
                  </TableRow>
                ))
              ) : bookings.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 8 }}>
                    <div className="flex flex-col items-center justify-center text-gray-400">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-50 text-gray-400">
                        <Ticket className="h-7 w-7" />
                      </div>
                      <p className="mt-3 text-base font-semibold text-gray-700">
                        Không tìm thấy đơn đặt vé nào
                      </p>
                      <p className="mt-1 text-xs text-gray-400">
                        Thử thay đổi bộ lọc tìm kiếm hoặc khoảng thời gian tra cứu.
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                bookings.map((b) => {
                  const badge = BOOKING_STATUS_BADGE[b.status];
                  return (
                    <TableRow
                      key={b.id}
                      hover
                      className="cursor-pointer transition-colors"
                      onClick={() => handleOpenDetail(b)}
                    >
                      <TableCell>
                        <span className="inline-block rounded-md bg-gray-100 px-2 py-1 font-mono text-xs font-bold text-gray-900">
                          {b.bookingCode}
                        </span>
                      </TableCell>

                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-semibold text-gray-900">
                            {b.customerName || "Khách vãng lai"}
                          </span>
                          <span className="text-xs text-gray-500">
                            {b.customerPhone || b.customerEmail || "--"}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="flex flex-col space-y-0.5">
                          <span className="line-clamp-1 font-medium text-gray-900" title={b.movieTitle}>
                            {b.movieTitle}
                          </span>
                          <span className="text-xs text-gray-500">
                            {b.cinemaName} • {b.roomName}
                          </span>
                          <span className="text-xs font-medium text-indigo-600">
                            {formatDateTime(b.startTime)}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="flex flex-wrap gap-1 max-w-[140px]">
                          {b.seatCodes && b.seatCodes.length > 0 ? (
                            b.seatCodes.map((code, idx) => (
                              <span
                                key={idx}
                                className="rounded bg-indigo-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-indigo-700"
                              >
                                {code}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-gray-400">
                              {b.seatCount > 0 ? `${b.seatCount} ghế` : "--"}
                            </span>
                          )}
                        </div>
                      </TableCell>

                      <TableCell>
                        <span className="font-bold text-gray-900">
                          {formatCurrency(b.totalAmount)}
                        </span>
                      </TableCell>

                      <TableCell>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge.bg} ${badge.text} ${badge.border}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                          {badge.label}
                        </span>
                      </TableCell>

                      <TableCell>
                        <span className="text-xs text-gray-500">
                          {formatDateTime(b.createdAt)}
                        </span>
                      </TableCell>

                      <TableCell align="center" onClick={(e) => e.stopPropagation()}>
                        <Tooltip title="Xem chi tiết đơn">
                          <button
                            type="button"
                            onClick={() => handleOpenDetail(b)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200 transition-colors"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <div className="flex flex-col items-center justify-between gap-4 border-t border-gray-100 bg-gray-50/50 px-6 py-4 sm:flex-row">
          <p className="text-xs text-gray-500">
            Hiển thị <span className="font-semibold text-gray-800">{bookings.length}</span> /{" "}
            <span className="font-semibold text-gray-800">{totalElements}</span> đơn đặt vé
          </p>

          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </div>
      </div>

      <BookingDetailModal
        bookingSummary={selectedBooking}
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setSelectedBooking(null);
        }}
      />
    </div>
  );
}
