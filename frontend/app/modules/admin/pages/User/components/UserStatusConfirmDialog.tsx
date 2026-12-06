"use client";

import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import { Lock, TriangleAlert, Unlock } from "lucide-react";
import React, { useState } from "react";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/apiClient";
import { type AdminUser, userApiService } from "@/services/userApi";

interface UserStatusConfirmDialogProps {
  user: AdminUser | null;
  open: boolean;
  onClose: () => void;
  onSuccess: (updated: AdminUser) => void;
}

export default function UserStatusConfirmDialog({
  user,
  open,
  onClose,
  onSuccess,
}: UserStatusConfirmDialogProps) {
  const [loading, setLoading] = useState(false);

  if (!user) return null;

  const isLocking = user.status === "ACTIVE";
  const targetStatus = isLocking ? "LOCKED" : "ACTIVE";

  const handleConfirm = async () => {
    setLoading(true);
    try {
      const updated = await userApiService.updateStatus(user.id, targetStatus);
      toast.success(
        isLocking
          ? `Đã khóa tài khoản của ${user.fullName}`
          : `Đã mở khóa tài khoản của ${user.fullName}`
      );
      onSuccess(updated);
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, `Không thể ${isLocking ? "khóa" : "mở khóa"} tài khoản`));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onClose}
      maxWidth="xs"
      fullWidth
      slotProps={{
        paper: { sx: { borderRadius: "16px", p: 1 } },
      }}
    >
      <DialogTitle className="flex items-center gap-3 pb-2 pt-4">
        <div
          className={`flex h-10 w-10 items-center justify-center rounded-xl ${
            isLocking ? "bg-rose-100 text-rose-600" : "bg-emerald-100 text-emerald-600"
          }`}
        >
          {isLocking ? <Lock className="h-5 w-5" /> : <Unlock className="h-5 w-5" />}
        </div>
        <div>
          <h3 className="text-base font-bold text-gray-900">
            {isLocking ? "Khóa tài khoản người dùng" : "Mở khóa tài khoản"}
          </h3>
          <p className="text-xs text-gray-500">ID #{user.id} • {user.email}</p>
        </div>
      </DialogTitle>

      <DialogContent className="pt-2">
        {isLocking ? (
          <div className="space-y-3">
            <p className="text-sm text-gray-600 leading-relaxed">
              Bạn có chắc chắn muốn khóa tài khoản của{" "}
              <strong className="text-gray-900">{user.fullName}</strong>?
            </p>
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs text-amber-800">
              <TriangleAlert className="h-4 w-4 flex-shrink-0 text-amber-600 mt-0.5" />
              <span>
                Sau khi bị khóa, người dùng này sẽ không thể đăng nhập hoặc tiến hành đặt vé trên hệ thống cho đến khi được quản trị viên mở khóa.
              </span>
            </div>
          </div>
        ) : (
          <p className="text-sm text-gray-600 leading-relaxed">
            Bạn có chắc chắn muốn mở khóa tài khoản cho{" "}
            <strong className="text-gray-900">{user.fullName}</strong>? Người dùng sẽ có thể đăng nhập bình thường ngay sau khi kích hoạt.
          </p>
        )}
      </DialogContent>

      <DialogActions className="border-t border-gray-100 px-4 py-3 gap-2">
        <button
          type="button"
          disabled={loading}
          onClick={onClose}
          className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-50"
        >
          Hủy bỏ
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={handleConfirm}
          className={`rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors disabled:opacity-50 ${
            isLocking
              ? "bg-rose-600 hover:bg-rose-700 focus:ring-rose-500"
              : "bg-emerald-600 hover:bg-emerald-700 focus:ring-emerald-500"
          }`}
        >
          {loading
            ? "Đang xử lý..."
            : isLocking
            ? "Xác nhận khóa"
            : "Xác nhận mở khóa"}
        </button>
      </DialogActions>
    </Dialog>
  );
}
