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
  Lock,
  Mail,
  Phone,
  RefreshCw,
  Search,
  Shield,
  Unlock,
  Users,
} from "lucide-react";
import Image from "next/image";
import React, { useEffect, useState } from "react";
import Pagination from "@/app/modules/admin/components/Pagination";
import { getErrorMessage, type PageResponse } from "@/lib/apiClient";
import type { UserRole } from "@/lib/auth/session";
import {
  type AdminUser,
  type AdminUserFilterParams,
  type UserStatus,
  USER_ROLE_BADGE,
  USER_STATUS_BADGE,
  userApiService,
} from "@/services/userApi";
import UserDetailModal from "./components/UserDetailModal";
import UserStatusConfirmDialog from "./components/UserStatusConfirmDialog";

const PAGE_SIZE = 10;
const SEARCH_DELAY_MS = 400;

export default function UserManagement() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [page, setPage] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | UserRole>("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | UserStatus>("ALL");

  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [statusTargetUser, setStatusTargetUser] = useState<AdminUser | null>(null);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(0);
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let ignore = false;

    Promise.resolve().then(() => {
      if (!ignore) {
        setLoading(true);
        setError(null);
      }
    });

    const params: AdminUserFilterParams = {
      page,
      size: PAGE_SIZE,
    };
    if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
    if (roleFilter !== "ALL") params.role = roleFilter;
    if (statusFilter !== "ALL") params.status = statusFilter;

    userApiService
      .getAll(params)
      .then((res: PageResponse<AdminUser>) => {
        if (!ignore) {
          setUsers(res.content || []);
          setTotalPages(res.totalPages || 0);
          setTotalElements(res.totalElements || 0);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError(getErrorMessage(err, "Không thể tải danh sách người dùng"));
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [page, debouncedSearch, roleFilter, statusFilter, reloadKey]);

  const handleResetFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setRoleFilter("ALL");
    setStatusFilter("ALL");
    setPage(0);
  };

  const handleOpenDetail = (u: AdminUser) => {
    setSelectedUser(u);
    setDetailOpen(true);
  };

  const handleOpenStatusConfirm = (u: AdminUser) => {
    setStatusTargetUser(u);
    setStatusDialogOpen(true);
  };

  const handleUserUpdated = (updated: AdminUser) => {
    setUsers((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    if (selectedUser?.id === updated.id) {
      setSelectedUser(updated);
    }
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
            Quản lý Người dùng
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Xem danh sách tài khoản, tìm kiếm, phân quyền vai trò và khóa/mở khóa người dùng trên toàn hệ thống.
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
              placeholder="Tìm theo tên, email hoặc SĐT..."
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
              label="Vai trò"
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value as "ALL" | UserRole);
                setPage(0);
              }}
              sx={{ "& .MuiOutlinedInput-root": { borderRadius: "10px" } }}
            >
              <MenuItem value="ALL">Tất cả vai trò</MenuItem>
              <MenuItem value="CUSTOMER">Khách hàng (CUSTOMER)</MenuItem>
              <MenuItem value="STAFF">Nhân viên (STAFF)</MenuItem>
              <MenuItem value="ADMIN">Quản trị viên (ADMIN)</MenuItem>
            </TextField>
          </div>

          <div>
            <TextField
              select
              size="small"
              fullWidth
              label="Trạng thái"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as "ALL" | UserStatus);
                setPage(0);
              }}
              sx={{ "& .MuiOutlinedInput-root": { borderRadius: "10px" } }}
            >
              <MenuItem value="ALL">Tất cả trạng thái</MenuItem>
              <MenuItem value="ACTIVE">Đang hoạt động</MenuItem>
              <MenuItem value="LOCKED">Đã khóa</MenuItem>
            </TextField>
          </div>

          <div className="flex items-center">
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
                  NGƯỜI DÙNG
                </TableCell>
                <TableCell sx={{ fontWeight: 600, fontSize: "0.8125rem", color: "#4b5563" }}>
                  LIÊN HỆ (EMAIL / SĐT)
                </TableCell>
                <TableCell sx={{ fontWeight: 600, fontSize: "0.8125rem", color: "#4b5563" }}>
                  VAI TRÒ
                </TableCell>
                <TableCell sx={{ fontWeight: 600, fontSize: "0.8125rem", color: "#4b5563" }}>
                  TRẠNG THÁI
                </TableCell>
                <TableCell sx={{ fontWeight: 600, fontSize: "0.8125rem", color: "#4b5563" }}>
                  ĐĂNG NHẬP
                </TableCell>
                <TableCell sx={{ fontWeight: 600, fontSize: "0.8125rem", color: "#4b5563" }}>
                  NGÀY TẠO
                </TableCell>
                <TableCell
                  align="center"
                  sx={{ fontWeight: 600, fontSize: "0.8125rem", color: "#4b5563" }}
                >
                  THAO TÁC
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton width={140} /><Skeleton width={80} height={16} /></TableCell>
                    <TableCell><Skeleton width={180} /><Skeleton width={100} height={16} /></TableCell>
                    <TableCell><Skeleton width={90} /></TableCell>
                    <TableCell><Skeleton width={100} /></TableCell>
                    <TableCell><Skeleton width={80} /></TableCell>
                    <TableCell><Skeleton width={110} /></TableCell>
                    <TableCell align="center"><Skeleton variant="circular" width={28} height={28} /></TableCell>
                  </TableRow>
                ))
              ) : users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 8 }}>
                    <div className="flex flex-col items-center justify-center text-gray-400">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-50 text-gray-400">
                        <Users className="h-7 w-7" />
                      </div>
                      <p className="mt-3 text-base font-semibold text-gray-700">
                        Không tìm thấy người dùng nào
                      </p>
                      <p className="mt-1 text-xs text-gray-400">
                        Thử điều chỉnh lại từ khóa tìm kiếm hoặc bỏ chọn các bộ lọc.
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                users.map((u) => {
                  const roleBadge = USER_ROLE_BADGE[u.role];
                  const statusBadge = USER_STATUS_BADGE[u.status];

                  return (
                    <TableRow
                      key={u.id}
                      hover
                      className="cursor-pointer transition-colors"
                      onClick={() => handleOpenDetail(u)}
                    >
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {u.avatarUrl ? (
                            <div className="relative h-10 w-10 flex-shrink-0 overflow-hidden rounded-full border border-gray-200">
                              <Image
                                src={u.avatarUrl}
                                alt={u.fullName}
                                fill
                                className="object-cover"
                                unoptimized
                              />
                            </div>
                          ) : (
                            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-700">
                              {u.fullName ? u.fullName.charAt(0).toUpperCase() : "U"}
                            </div>
                          )}
                          <div className="flex flex-col min-w-0">
                            <span className="truncate font-semibold text-gray-900" title={u.fullName}>
                              {u.fullName}
                            </span>
                            <span className="text-xs text-gray-400">ID: #{u.id}</span>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="flex flex-col space-y-0.5">
                          <span className="text-xs text-gray-800 flex items-center gap-1">
                            <Mail className="h-3 w-3 text-gray-400 flex-shrink-0" />
                            {u.email}
                          </span>
                          {u.phone && (
                            <span className="text-xs text-gray-500 flex items-center gap-1">
                              <Phone className="h-3 w-3 text-gray-400 flex-shrink-0" />
                              {u.phone}
                            </span>
                          )}
                        </div>
                      </TableCell>

                      <TableCell>
                        <span
                          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${roleBadge.bg} ${roleBadge.text} ${roleBadge.border}`}
                        >
                          <Shield className="mr-1 h-3 w-3" />
                          {roleBadge.label}
                        </span>
                      </TableCell>

                      <TableCell>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusBadge.bg} ${statusBadge.text} ${statusBadge.border}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${statusBadge.dot}`} />
                          {statusBadge.label}
                        </span>
                      </TableCell>

                      <TableCell>
                        {u.provider === "GOOGLE" ? (
                          <span className="inline-block rounded bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">
                            Google
                          </span>
                        ) : (
                          <span className="inline-block rounded bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-700">
                            Cục bộ
                          </span>
                        )}
                      </TableCell>

                      <TableCell>
                        <span className="text-xs text-gray-500">
                          {formatDateTime(u.createdAt)}
                        </span>
                      </TableCell>

                      <TableCell align="center" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1.5">
                          <Tooltip title="Xem chi tiết tài khoản">
                            <button
                              type="button"
                              onClick={() => handleOpenDetail(u)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200 transition-colors"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                          </Tooltip>

                          <Tooltip title={u.status === "ACTIVE" ? "Khóa tài khoản" : "Mở khóa tài khoản"}>
                            <button
                              type="button"
                              onClick={() => handleOpenStatusConfirm(u)}
                              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                                u.status === "ACTIVE"
                                  ? "border-gray-200 text-gray-500 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200"
                                  : "border-emerald-200 text-emerald-600 bg-emerald-50 hover:bg-emerald-100"
                              }`}
                            >
                              {u.status === "ACTIVE" ? (
                                <Lock className="h-4 w-4" />
                              ) : (
                                <Unlock className="h-4 w-4" />
                              )}
                            </button>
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

        <div className="flex flex-col items-center justify-between gap-4 border-t border-gray-100 bg-gray-50/50 px-6 py-4 sm:flex-row">
          <p className="text-xs text-gray-500">
            Hiển thị <span className="font-semibold text-gray-800">{users.length}</span> /{" "}
            <span className="font-semibold text-gray-800">{totalElements}</span> người dùng
          </p>

          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </div>
      </div>

      <UserDetailModal
        user={selectedUser}
        open={detailOpen}
        onClose={() => {
          setDetailOpen(false);
          setSelectedUser(null);
        }}
        onUserUpdated={handleUserUpdated}
        onOpenConfirmStatus={handleOpenStatusConfirm}
      />

      <UserStatusConfirmDialog
        user={statusTargetUser}
        open={statusDialogOpen}
        onClose={() => {
          setStatusDialogOpen(false);
          setStatusTargetUser(null);
        }}
        onSuccess={handleUserUpdated}
      />
    </div>
  );
}
