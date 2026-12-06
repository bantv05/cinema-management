"use client";

import Link from "next/link";
import { Eye, EyeOff, Film } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { getErrorMessage } from "@/lib/apiClient";
import { clearAccessToken, setAccessToken } from "@/lib/auth/tokenStorage";
import { authApiService } from "@/services/authApi";
import AdminThemeProvider from "../../layout/AdminThemeProvider";

export type LoginNotice = "forbidden" | "session" | "unavailable";

const NOTICE_MESSAGE: Record<LoginNotice, string> = {
  forbidden: "Tài khoản hiện tại không có quyền truy cập trang quản trị.",
  session: "Phiên đăng nhập đã hết hạn hoặc không hợp lệ. Vui lòng đăng nhập lại.",
  unavailable: "Không kết nối được tới server. Kiểm tra backend đã chạy chưa.",
};

interface AdminLoginProps {
  nextPath: string;
  notice: LoginNotice | null;
}

export default function AdminLogin({ nextPath, notice }: AdminLoginProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(notice ? NOTICE_MESSAGE[notice] : null);

  useEffect(() => {
    if (notice === "session" || notice === "forbidden") clearAccessToken();
  }, [notice]);

  // Xử lý đăng nhập tài khoản quản trị
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError("Vui lòng nhập đầy đủ email và mật khẩu.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await authApiService.login({ email: trimmedEmail, password });
      if (res.user.role !== "ADMIN") {
        clearAccessToken();
        setError("Tài khoản này không có quyền quản trị.");
        return;
      }
      setAccessToken(res.accessToken, res.expiresIn);
      router.replace(nextPath);
      router.refresh();
    } catch (err) {
      setError(getErrorMessage(err, "Email hoặc mật khẩu không đúng."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminThemeProvider>
      <div className="flex min-h-screen w-full items-center justify-center bg-slate-50 px-4 py-10 text-slate-900">
        <div className="w-full max-w-[420px] rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
          <div className="mb-7 flex flex-col items-center text-center">
            <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Film className="h-6 w-6" aria-hidden />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Đăng nhập quản trị
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Hệ thống quản lý rạp chiếu phim Cinemê
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Email
              </label>
              <input
                id="admin-email"
                name="email"
                type="email"
                autoComplete="email"
                autoFocus
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@cinestar.vn"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/15"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Mật khẩu
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-3.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 flex w-full items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              {submitting ? "Đang đăng nhập..." : "Đăng nhập"}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-4 text-center">
            <Link
              href="/"
              className="text-xs font-medium text-slate-500 transition hover:text-indigo-600"
            >
              ← Quay lại trang chủ
            </Link>
          </div>
        </div>
      </div>
    </AdminThemeProvider>
  );
}
