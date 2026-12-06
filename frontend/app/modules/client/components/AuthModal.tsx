"use client";

import { useState, useEffect, useSyncExternalStore, useCallback } from "react";
import { createPortal } from "react-dom";
import { X, Eye, EyeOff, Loader2 } from "lucide-react";
import { authApiService, type AuthResponse } from "@/services/authApi";
import { setAccessToken, setRefreshToken, setStoredUser } from "@/lib/auth/tokenStorage";
import { notify } from "./Notification";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: "login" | "register";
  onSuccess?: (authResponse: AuthResponse) => void;
}

const emptySubscribe = () => () => {};

export default function AuthModal({
  isOpen,
  onClose,
  initialMode = "login",
  onSuccess,
}: AuthModalProps) {
  const isClient = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [authMode, setAuthMode] = useState<"login" | "register">(initialMode);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const [loginForm, setLoginForm] = useState({
    email: "",
    password: "",
  });

  const [registerForm, setRegisterForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);

  const [prevInitialMode, setPrevInitialMode] = useState(initialMode);
  if (initialMode !== prevInitialMode) {
    setPrevInitialMode(initialMode);
    setAuthMode(initialMode);
  }

  const clearErrors = useCallback(() => {
    setErrors({});
    setGeneralError(null);
  }, []);

  const handleClose = useCallback(() => {
    clearErrors();
    setIsLoading(false);
    setShowPassword(false);
    setShowConfirmPassword(false);
    onClose();
  }, [clearErrors, onClose]);

  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, handleClose]);

  if (!isClient || !isOpen) return null;

  const validateEmail = (val: string): string => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!val.trim()) return "Email không được để trống";
    if (!emailRegex.test(val)) return "Email không đúng định dạng";
    return "";
  };

  const validatePhone = (val: string): string => {
    if (!val.trim()) return "";
    const phoneRegex = /^(0|\+84)[0-9]{9,10}$/;
    if (!phoneRegex.test(val)) return "Số điện thoại không đúng định dạng (VD: 0912345678)";
    return "";
  };

  const validatePassword = (val: string): string => {
    if (!val) return "Mật khẩu không được để trống";
    if (val.length < 8) return "Mật khẩu phải có ít nhất 8 ký tự";
    if (val.length > 72) return "Mật khẩu không được quá 72 ký tự";
    return "";
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    clearErrors();

    const emailErr = validateEmail(loginForm.email);
    if (emailErr) {
      setErrors({ email: emailErr });
      return;
    }
    if (!loginForm.password) {
      setErrors({ password: "Vui lòng nhập mật khẩu" });
      return;
    }

    setIsLoading(true);
    try {
      const res = await authApiService.login({
        email: loginForm.email.trim(),
        password: loginForm.password,
      });

      setAccessToken(res.accessToken, res.expiresIn);
      setRefreshToken(res.refreshToken);
      setStoredUser(res.user);

      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("userDataUpdated"));
      }

      notify.success("Đăng nhập thành công!", `Chào mừng ${res.user.fullName || res.user.email}`);
      handleClose();
      onSuccess?.(res);
    } catch (err: unknown) {
      const errorMsg =
        (err as { message?: string })?.message || "Đăng nhập thất bại. Vui lòng kiểm tra lại email hoặc mật khẩu.";
      setGeneralError(errorMsg);
      notify.error("Đăng nhập thất bại", errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    clearErrors();

    const fieldErrors: Record<string, string> = {};

    if (!registerForm.fullName.trim()) {
      fieldErrors.fullName = "Họ và tên không được để trống";
    }

    const emailErr = validateEmail(registerForm.email);
    if (emailErr) fieldErrors.email = emailErr;

    const phoneErr = validatePhone(registerForm.phone);
    if (phoneErr) fieldErrors.phone = phoneErr;

    const passErr = validatePassword(registerForm.password);
    if (passErr) fieldErrors.password = passErr;

    if (registerForm.password !== registerForm.confirmPassword) {
      fieldErrors.confirmPassword = "Mật khẩu xác nhận không khớp";
    }

    if (Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors);
      return;
    }

    setIsLoading(true);
    try {
      const res = await authApiService.register({
        fullName: registerForm.fullName.trim(),
        email: registerForm.email.trim(),
        password: registerForm.password,
        phone: registerForm.phone.trim() || undefined,
      });

      setAccessToken(res.accessToken, res.expiresIn);
      setRefreshToken(res.refreshToken);
      setStoredUser(res.user);

      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("userDataUpdated"));
      }

      notify.success("Đăng ký tài khoản thành công!", `Chào mừng bạn gia nhập Cinemê`);
      handleClose();
      onSuccess?.(res);
    } catch (err: unknown) {
      const errorMsg =
        (err as { message?: string })?.message || "Đăng ký thất bại. Email có thể đã được sử dụng.";
      setGeneralError(errorMsg);
      notify.error("Đăng ký không thành công", errorMsg);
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

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 overflow-y-auto"
    >
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-xs transition-opacity"
        onClick={handleClose}
      />

      <div
        className="relative z-10 w-full max-w-md my-auto overflow-hidden rounded-2xl border border-gray-400/20 bg-[#24221e] p-6 text-white shadow-2xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleClose}
          aria-label="Đóng"
          className="absolute top-4 right-4 text-gray-400 transition hover:text-white cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-6 flex rounded-lg border border-gray-400/20 bg-[#1d1b17] p-1">
          <button
            type="button"
            onClick={() => {
              setAuthMode("login");
              clearErrors();
            }}
            className={`flex-1 rounded-md py-2 px-4 text-sm font-medium transition cursor-pointer ${
              authMode === "login"
                ? "bg-gradient-to-r from-[#ff7218] to-[#e06413] text-white shadow-md shadow-[#ff7218]/30 font-semibold"
                : "text-gray-400 hover:text-white hover:bg-white/5"
            }`}
          >
            Đăng nhập
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMode("register");
              clearErrors();
            }}
            className={`flex-1 rounded-md py-2 px-4 text-sm font-medium transition cursor-pointer ${
              authMode === "register"
                ? "bg-gradient-to-r from-[#ff7218] to-[#e06413] text-white shadow-md shadow-[#ff7218]/30 font-semibold"
                : "text-gray-400 hover:text-white hover:bg-white/5"
            }`}
          >
            Đăng ký
          </button>
        </div>

        {generalError && (
          <div className="mb-4 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
            {generalError}
          </div>
        )}

        <div className="relative">
          {authMode === "login" ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-300">
                  Email
                </label>
                <input
                  type="email"
                  value={loginForm.email}
                  onChange={(e) => {
                    setLoginForm({ ...loginForm, email: e.target.value });
                    if (errors.email) setErrors({ ...errors, email: "" });
                  }}
                  className={`w-full rounded-lg border bg-[#1d1b17] p-3 text-sm text-white placeholder-gray-500 focus:outline-none transition ${
                    errors.email
                      ? "border-red-500 focus:border-red-500"
                      : "border-gray-400/30 focus:border-[#ff7218]"
                  }`}
                  placeholder="Nhập email của bạn"
                  required
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-red-400">{errors.email}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-300">
                  Mật khẩu
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={loginForm.password}
                    onChange={(e) => {
                      setLoginForm({ ...loginForm, password: e.target.value });
                      if (errors.password) setErrors({ ...errors, password: "" });
                    }}
                    className={`w-full rounded-lg border bg-[#1d1b17] p-3 pr-11 text-sm text-white placeholder-gray-500 focus:outline-none transition ${
                      errors.password
                        ? "border-red-500 focus:border-red-500"
                        : "border-gray-400/30 focus:border-[#ff7218]"
                    }`}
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
                {errors.password && (
                  <p className="mt-1 text-xs text-red-400">{errors.password}</p>
                )}
              </div>

              <div className="text-right">
                <button
                  type="button"
                  onClick={() =>
                    notify.info("Quên mật khẩu", "Vui lòng liên hệ quản trị viên hoặc sử dụng email để đặt lại.")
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
          ) : (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-300">
                  Họ và tên
                </label>
                <input
                  type="text"
                  value={registerForm.fullName}
                  onChange={(e) => {
                    setRegisterForm({ ...registerForm, fullName: e.target.value });
                    if (errors.fullName) setErrors({ ...errors, fullName: "" });
                  }}
                  className={`w-full rounded-lg border bg-[#1d1b17] p-2.5 text-sm text-white placeholder-gray-500 focus:outline-none transition ${
                    errors.fullName
                      ? "border-red-500 focus:border-red-500"
                      : "border-gray-400/30 focus:border-[#ff7218]"
                  }`}
                  placeholder="Nhập họ và tên của bạn"
                  required
                />
                {errors.fullName && (
                  <p className="mt-1 text-xs text-red-400">{errors.fullName}</p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-300">
                  Email
                </label>
                <input
                  type="email"
                  value={registerForm.email}
                  onChange={(e) => {
                    setRegisterForm({ ...registerForm, email: e.target.value });
                    if (errors.email) setErrors({ ...errors, email: "" });
                  }}
                  className={`w-full rounded-lg border bg-[#1d1b17] p-2.5 text-sm text-white placeholder-gray-500 focus:outline-none transition ${
                    errors.email
                      ? "border-red-500 focus:border-red-500"
                      : "border-gray-400/30 focus:border-[#ff7218]"
                  }`}
                  placeholder="Nhập email của bạn"
                  required
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-red-400">{errors.email}</p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-300">
                  Số điện thoại
                </label>
                <input
                  type="tel"
                  value={registerForm.phone}
                  onChange={(e) => {
                    setRegisterForm({ ...registerForm, phone: e.target.value });
                    if (errors.phone) setErrors({ ...errors, phone: "" });
                  }}
                  className={`w-full rounded-lg border bg-[#1d1b17] p-2.5 text-sm text-white placeholder-gray-500 focus:outline-none transition ${
                    errors.phone
                      ? "border-red-500 focus:border-red-500"
                      : "border-gray-400/30 focus:border-[#ff7218]"
                  }`}
                  placeholder="VD: 0987654321"
                />
                {errors.phone && (
                  <p className="mt-1 text-xs text-red-400">{errors.phone}</p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-300">
                  Mật khẩu (ít nhất 8 ký tự)
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={registerForm.password}
                    onChange={(e) => {
                      setRegisterForm({ ...registerForm, password: e.target.value });
                      if (errors.password) setErrors({ ...errors, password: "" });
                    }}
                    className={`w-full rounded-lg border bg-[#1d1b17] p-2.5 pr-11 text-sm text-white placeholder-gray-500 focus:outline-none transition ${
                      errors.password
                        ? "border-red-500 focus:border-red-500"
                        : "border-gray-400/30 focus:border-[#ff7218]"
                    }`}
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
                {errors.password && (
                  <p className="mt-1 text-xs text-red-400">{errors.password}</p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-300">
                  Xác nhận mật khẩu
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    value={registerForm.confirmPassword}
                    onChange={(e) => {
                      setRegisterForm({ ...registerForm, confirmPassword: e.target.value });
                      if (errors.confirmPassword) setErrors({ ...errors, confirmPassword: "" });
                    }}
                    className={`w-full rounded-lg border bg-[#1d1b17] p-2.5 pr-11 text-sm text-white placeholder-gray-500 focus:outline-none transition ${
                      errors.confirmPassword
                        ? "border-red-500 focus:border-red-500"
                        : "border-gray-400/30 focus:border-[#ff7218]"
                    }`}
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
                  <span>Đăng ký</span>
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
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
