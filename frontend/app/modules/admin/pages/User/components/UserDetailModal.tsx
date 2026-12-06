"use client";

import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import {
  Calendar,
  Clock,
  KeyRound,
  Lock,
  Mail,
  Phone,
  Shield,
  Unlock,
  User,
  X,
} from "lucide-react";
import Image from "next/image";
import React, { useState } from "react";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/apiClient";
import type { UserRole } from "@/lib/auth/session";
import {
  type AdminUser,
  USER_ROLE_BADGE,
  USER_STATUS_BADGE,
  userApiService,
} from "@/services/userApi";

interface UserDetailModalProps {
  user: AdminUser | null;
  open: boolean;
  onClose: () => void;
  onUserUpdated?: (updated: AdminUser) => void;
  onOpenConfirmStatus?: (user: AdminUser) => void;
}

export default function UserDetailModal({
  user,
  open,
  onClose,
  onUserUpdated,
  onOpenConfirmStatus,
}: UserDetailModalProps) {
  const [editingRole, setEditingRole] = useState(false);
  const [newRole, setNewRole] = useState<UserRole>("CUSTOMER");
  const [updatingRole, setUpdatingRole] = useState(false);

  if (!user) return null;

  const roleCfg = USER_ROLE_BADGE[user.role];
  const statusCfg = USER_STATUS_BADGE[user.status];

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

  const handleChangeRoleSubmit = async () => {
    if (newRole === user.role) {
      setEditingRole(false);
      return;
    }
    setUpdatingRole(true);
    try {
      const updated = await userApiService.updateRole(user.id, newRole);
      toast.success(`Đã cập nhật vai trò thành ${newRole}`);
      setEditingRole(false);
      if (onUserUpdated) onUserUpdated(updated);
    } catch (err) {
      toast.error(getErrorMessage(err, "Không thể cập nhật vai trò"));
    } finally {
      setUpdatingRole(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      slotProps={{
        paper: {
          sx: { borderRadius: "16px", overflow: "hidden" },
        },
      }}
    >
      <DialogTitle className="flex items-center justify-between border-b border-gray-100 bg-gray-50/80 px-6 py-4">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <User className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900">Chi tiết người dùng</h3>
            <p className="text-xs text-gray-500">ID tài khoản: #{user.id}</p>
          </div>
        </div>
        <IconButton onClick={onClose} size="small" className="text-gray-400 hover:text-gray-700">
          <X className="h-5 w-5" />
        </IconButton>
      </DialogTitle>

      <DialogContent className="space-y-6 p-6">
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-gray-100 bg-gray-50/60 p-5 text-center sm:flex-row sm:text-left">
          {user.avatarUrl ? (
            <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-full border-2 border-indigo-200">
              <Image
                src={user.avatarUrl}
                alt={user.fullName}
                fill
                className="object-cover"
                unoptimized
              />
            </div>
          ) : (
            <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xl font-bold text-white shadow-sm">
              {user.fullName ? user.fullName.charAt(0).toUpperCase() : "U"}
            </div>
          )}
          <div className="min-w-0 flex-1 space-y-1">
            <h4 className="truncate text-lg font-bold text-gray-900">{user.fullName}</h4>
            <p className="text-xs text-gray-500 flex items-center justify-center sm:justify-start gap-1">
              <Mail className="h-3.5 w-3.5 text-gray-400" />
              {user.email}
            </p>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
              <span
                className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${roleCfg.bg} ${roleCfg.text} ${roleCfg.border}`}
              >
                <Shield className="mr-1 h-3 w-3" />
                {roleCfg.label}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusCfg.bg} ${statusCfg.text} ${statusCfg.border}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${statusCfg.dot}`} />
                {statusCfg.label}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-4 space-y-3 text-sm">
          <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
            <span className="flex items-center gap-2 text-gray-500">
              <Phone className="h-4 w-4 text-gray-400" /> Số điện thoại:
            </span>
            <span className="font-semibold text-gray-800">{user.phone || "-- Chưa cập nhật --"}</span>
          </div>

          <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
            <span className="flex items-center gap-2 text-gray-500">
              <KeyRound className="h-4 w-4 text-gray-400" /> Phương thức đăng nhập:
            </span>
            <span className="inline-flex items-center gap-1 font-medium text-gray-800">
              {user.provider === "GOOGLE" ? (
                <span className="rounded bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">
                  Google OAuth2
                </span>
              ) : (
                <span className="rounded bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-700">
                  Mật khẩu cục bộ (LOCAL)
                </span>
              )}
            </span>
          </div>

          <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
            <span className="flex items-center gap-2 text-gray-500">
              <Calendar className="h-4 w-4 text-gray-400" /> Ngày tạo tài khoản:
            </span>
            <span className="text-gray-700">{formatDateTime(user.createdAt)}</span>
          </div>

          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-gray-500">
              <Clock className="h-4 w-4 text-gray-400" /> Cập nhật lần cuối:
            </span>
            <span className="text-gray-700">{formatDateTime(user.updatedAt)}</span>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-gray-50/50 p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-indigo-600" />
              <span className="text-xs font-bold uppercase tracking-wider text-gray-700">
                Phân quyền tài khoản
              </span>
            </div>
            {!editingRole && (
              <button
                type="button"
                onClick={() => {
                  setNewRole(user.role);
                  setEditingRole(true);
                }}
                className="text-xs font-semibold text-indigo-600 hover:underline"
              >
                Đổi vai trò
              </button>
            )}
          </div>

          {editingRole ? (
            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
              <TextField
                select
                size="small"
                fullWidth
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as UserRole)}
                sx={{ "& .MuiOutlinedInput-root": { borderRadius: "10px", bgcolor: "#ffffff" } }}
              >
                <MenuItem value="CUSTOMER">Khách hàng (CUSTOMER)</MenuItem>
                <MenuItem value="STAFF">Nhân viên rạp (STAFF)</MenuItem>
                <MenuItem value="ADMIN">Quản trị viên (ADMIN)</MenuItem>
              </TextField>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={updatingRole}
                  onClick={handleChangeRoleSubmit}
                  className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {updatingRole ? "Lưu..." : "Xác nhận"}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingRole(false)}
                  className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
                >
                  Hủy
                </button>
              </div>
            </div>
          ) : (
            <p className="text-xs text-gray-500">
              Hiện tại tài khoản đang có quyền: <strong className="text-gray-800">{user.role}</strong>.
              Quản trị viên có thể thay đổi vai trò để cấp quyền tương ứng.
            </p>
          )}
        </div>
      </DialogContent>

      <div className="flex items-center justify-between border-t border-gray-100 bg-gray-50 px-6 py-3">
        {onOpenConfirmStatus && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenConfirmStatus(user);
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold shadow-sm transition-colors ${
              user.status === "ACTIVE"
                ? "border-rose-200 bg-white text-rose-600 hover:bg-rose-50"
                : "border-emerald-200 bg-white text-emerald-600 hover:bg-emerald-50"
            }`}
          >
            {user.status === "ACTIVE" ? (
              <>
                <Lock className="h-3.5 w-3.5" /> Khóa tài khoản
              </>
            ) : (
              <>
                <Unlock className="h-3.5 w-3.5" /> Mở khóa tài khoản
              </>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={onClose}
          className="ml-auto rounded-xl border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-700 shadow-sm hover:bg-gray-50"
        >
          Đóng
        </button>
      </div>
    </Dialog>
  );
}
