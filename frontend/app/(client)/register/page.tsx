"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Film, Eye, EyeOff, Loader2, ArrowLeft } from "lucide-react";
import { authApiService } from "@/services/authApi";
import { setAccessToken, setRefreshToken, setStoredUser } from "@/lib/auth/tokenStorage";
import { notify } from "@/app/modules/client/components/Notification";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") || "/";

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!fullName.trim()) errs.fullName = "Họ và tên không được để trống";
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim()) {
      errs.email = "Email không được để trống";
    } else if (!emailRegex.test(email)) {
      errs.email = "Email không đúng định dạng";
    }

    if (phone.trim()) {
      const phoneRegex = /^(0|\+84)[0-9]{9,10}$/;
      if (!phoneRegex.test(phone.trim())) {
        errs.phone = "Số điện thoại không hợp lệ (VD: 0912345678)";
      }
    }

    if (!password) {
      errs.password = "Mật khẩu không được để trống";
    } else if (password.length < 8) {
      errs.password = "Mật khẩu phải có ít nhất 8 ký tự";
    } else if (password.length > 72) {
      errs.password = "Mật khẩu không được quá 72 ký tự";
    }

    if (password !== confirmPassword) {
      errs.confirmPassword = "Mật khẩu xác nhận không khớp";
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneralError(null);

    if (!validate()) return;

    setIsLoading(true);
    try {
      const res = await authApiService.register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        phone: phone.trim() || undefined,
      });

      setAccessToken(res.accessToken, res.expiresIn);
      setRefreshToken(res.refreshToken);
      setStoredUser(res.user);

      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("userDataUpdated"));
      }

      notify.success("Đăng ký thành công!", "Chào mừng bạn đến với Cinemê!");
      router.push(redirect);
    } catch (err: unknown) {
      const msg =
        (err as { message?: string })?.message || "Đăng ký không thành công. Email có thể đã tồn tại.";
      setGeneralError(msg);
      notify.error("Đăng ký thất bại", msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    notify.info(
      "Đăng ký bằng Google",
      "Vui lòng thiết lập Google Client ID trong biến môi trường để kích hoạt OAuth popup."
    );
  };

  const handleFacebookLogin = () => {
    notify.info("Đăng ký bằng Facebook", "Tính năng liên kết tài khoản Facebook đang hoàn thiện.");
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
        <h1 className="text-xl font-bold text-white">Đăng ký thành viên</h1>
        <p className="mt-1 text-xs text-[#b8b3ab]">
          Trở thành thành viên Cinemê để tận hưởng hàng ngàn ưu đãi
        </p>
      </div>

      <div className="mb-6 flex rounded-lg border border-gray-400/20 bg-[#1d1b17] p-1">
        <Link
          href={`/login${redirect !== "/" ? `?redirect=${encodeURIComponent(redirect)}` : ""}`}
          className="flex-1 rounded-md py-2 px-4 text-center text-sm font-medium text-gray-400 hover:bg-white/5 hover:text-white transition"
        >
          Đăng nhập
        </Link>
        <button
          type="button"
          className="flex-1 rounded-md bg-gradient-to-r from-[#ff7218] to-[#e06413] py-2 px-4 text-sm font-semibold text-white shadow-md shadow-[#ff7218]/30"
        >
          Đăng ký
        </button>
      </div>

      {generalError && (
        <div className="mb-4 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
          {generalError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-300">Họ và tên</label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              if (errors.fullName) setErrors({ ...errors, fullName: "" });
            }}
            className="w-full rounded-lg border border-gray-400/30 bg-[#1d1b17] p-2.5 text-sm text-white placeholder-gray-500 focus:border-[#ff7218] focus:outline-none transition"
            placeholder="Nhập họ và tên"
            required
          />
          {errors.fullName && <p className="mt-1 text-xs text-red-400">{errors.fullName}</p>}
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-300">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) setErrors({ ...errors, email: "" });
            }}
            className="w-full rounded-lg border border-gray-400/30 bg-[#1d1b17] p-2.5 text-sm text-white placeholder-gray-500 focus:border-[#ff7218] focus:outline-none transition"
            placeholder="Nhập email của bạn"
            required
          />
          {errors.email && <p className="mt-1 text-xs text-red-400">{errors.email}</p>}
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-300">Số điện thoại</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              if (errors.phone) setErrors({ ...errors, phone: "" });
            }}
            className="w-full rounded-lg border border-gray-400/30 bg-[#1d1b17] p-2.5 text-sm text-white placeholder-gray-500 focus:border-[#ff7218] focus:outline-none transition"
            placeholder="VD: 0987654321"
          />
          {errors.phone && <p className="mt-1 text-xs text-red-400">{errors.phone}</p>}
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-300">Mật khẩu (ít nhất 8 ký tự)</label>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password) setErrors({ ...errors, password: "" });
              }}
              className="w-full rounded-lg border border-gray-400/30 bg-[#1d1b17] p-2.5 pr-11 text-sm text-white placeholder-gray-500 focus:border-[#ff7218] focus:outline-none transition"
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
          {errors.password && <p className="mt-1 text-xs text-red-400">{errors.password}</p>}
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-300">Xác nhận mật khẩu</label>
          <div className="relative">
            <input
              type={showConfirmPassword ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (errors.confirmPassword) setErrors({ ...errors, confirmPassword: "" });
              }}
              className="w-full rounded-lg border border-gray-400/30 bg-[#1d1b17] p-2.5 pr-11 text-sm text-white placeholder-gray-500 focus:border-[#ff7218] focus:outline-none transition"
              placeholder="Nhập lại mật khẩu"
              required
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              aria-label={showConfirmPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition cursor-pointer"
            >
              {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.confirmPassword && (
            <p className="mt-1 text-xs text-red-400">{errors.confirmPassword}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#ff7218] to-[#e06413] py-3 px-4 text-sm font-bold text-white shadow-lg shadow-[#ff7218]/25 transition hover:brightness-110 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Đang đăng ký...</span>
            </>
          ) : (
            <span>Đăng ký tài khoản</span>
          )}
        </button>

        <div className="mt-4">
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-600/60" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-[#24221e] px-2 text-gray-400">Hoặc đăng ký với</span>
            </div>
          </div>

          <div className="mt-3 flex gap-3">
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

export default function RegisterPage() {
  return (
    <div className="min-h-[calc(100vh-160px)] flex items-center justify-center px-4 py-12">
      <Suspense fallback={<div className="text-white text-center">Đang tải...</div>}>
        <RegisterForm />
      </Suspense>
    </div>
  );
}
