"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Film, Eye, EyeOff, Loader2, ArrowLeft } from "lucide-react";
import { authApiService } from "@/services/authApi";
import { setAccessToken, setRefreshToken, setStoredUser } from "@/lib/auth/tokenStorage";
import { notify } from "@/app/modules/client/components/Notification";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim()) {
      setError("Email không được để trống");
      return;
    }
    if (!password) {
      setError("Mật khẩu không được để trống");
      return;
    }

    setIsLoading(true);
    try {
      const res = await authApiService.login({
        email: email.trim(),
        password,
      });

      setAccessToken(res.accessToken, res.expiresIn);
      setRefreshToken(res.refreshToken);
      setStoredUser(res.user);

      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("userDataUpdated"));
      }

      notify.success("Đăng nhập thành công!", `Chào mừng ${res.user.fullName || res.user.email}`);
      router.push(redirect);
    } catch (err: unknown) {
      const msg =
        (err as { message?: string })?.message || "Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.";
      setError(msg);
      notify.error("Đăng nhập thất bại", msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    notify.info(
      "Đăng nhập bằng Google",
      "Vui lòng thiết lập Google Client ID trong biến môi trường để kích hoạt OAuth popup."
    );
  };

  const handleFacebookLogin = () => {
    notify.info("Đăng nhập bằng Facebook", "Tính năng liên kết tài khoản Facebook đang hoàn thiện.");
  };

  return (
    <div className="mx-auto w-full max-w-md rounded-2xl border border-gray-400/20 bg-[#24221e] p-6 text-white shadow-2xl sm:p-8">
      <div className="mb-6 flex flex-col items-center justify-center text-center">
        <Link href="/" className="flex items-center gap-2 mb-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#ff7218] to-[#e06413] text-white shadow-md shadow-[#ff7218]/30">
            <Film className="h-5 w-5" />
          </div>
          <span className="text-2xl font-black tracking-tight text-[#fefdfc]">
            Cinem<span className="text-[#ff7218]">ê</span>
          </span>
        </Link>
        <h1 className="text-xl font-bold text-white">Đăng nhập tài khoản</h1>
        <p className="mt-1 text-xs text-[#b8b3ab]">
          Xem phim bom tấn, tích điểm và nhận ưu đãi độc quyền
        </p>
      </div>

      <div className="mb-6 flex rounded-lg border border-gray-400/20 bg-[#1d1b17] p-1">
        <button
          type="button"
          className="flex-1 rounded-md bg-gradient-to-r from-[#ff7218] to-[#e06413] py-2 px-4 text-sm font-semibold text-white shadow-md shadow-[#ff7218]/30"
        >
          Đăng nhập
        </button>
        <Link
          href={`/register${redirect !== "/" ? `?redirect=${encodeURIComponent(redirect)}` : ""}`}
          className="flex-1 rounded-md py-2 px-4 text-center text-sm font-medium text-gray-400 hover:bg-white/5 hover:text-white transition"
        >
          Đăng ký
        </Link>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-300">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-gray-400/30 bg-[#1d1b17] p-3 text-sm text-white placeholder-gray-500 focus:border-[#ff7218] focus:outline-none transition"
            placeholder="Nhập email của bạn"
            required
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-300">Mật khẩu</label>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-gray-400/30 bg-[#1d1b17] p-3 pr-11 text-sm text-white placeholder-gray-500 focus:border-[#ff7218] focus:outline-none transition"
              placeholder="Nhập mật khẩu"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition cursor-pointer"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div className="text-right">
          <button
            type="button"
            onClick={() =>
              notify.info("Quên mật khẩu", "Vui lòng liên hệ hỗ trợ hoặc sử dụng email để khôi phục.")
            }
            className="text-xs text-[#ff7218] hover:underline cursor-pointer"
          >
            Quên mật khẩu?
          </button>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#ff7218] to-[#e06413] py-3 px-4 text-sm font-bold text-white shadow-lg shadow-[#ff7218]/25 transition hover:brightness-110 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Đang xử lý...</span>
            </>
          ) : (
            <span>Đăng nhập</span>
          )}
        </button>

        <div className="mt-6">
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-600/60" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-[#24221e] px-2 text-gray-400">Hoặc đăng nhập với</span>
            </div>
          </div>

          <div className="mt-4 flex gap-3">
            <button
              type="button"
              onClick={handleFacebookLogin}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#4267B2] py-2.5 px-3 text-xs font-semibold text-white shadow transition hover:bg-[#365899] cursor-pointer"
            >
              <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
              </svg>
              <span>Facebook</span>
            </button>
            <button
              type="button"
              onClick={handleGoogleLogin}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#db4437] py-2.5 px-3 text-xs font-semibold text-white shadow transition hover:bg-[#c23321] cursor-pointer"
            >
              <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z" />
              </svg>
              <span>Google</span>
            </button>
          </div>
        </div>
      </form>

      <div className="mt-6 text-center">
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-xs text-[#b8b3ab] hover:text-[#ff7218] transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Quay lại trang chủ Cinemê</span>
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-[calc(100vh-160px)] flex items-center justify-center px-4 py-12">
      <Suspense fallback={<div className="text-white text-center">Đang tải...</div>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
