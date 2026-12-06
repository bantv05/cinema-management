import axios, { AxiosError } from "axios";
import { clearAccessToken, getAccessToken } from "./auth/tokenStorage";

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "") || "/api/v1";

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
});

// Tự động đính kèm JWT access token vào mọi request
apiClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.set("Authorization", `Bearer ${token}`);
  return config;
});

const SKIP_401_REDIRECT = ["/auth/login", "/auth/register", "/auth/refresh", "/auth/google"];

// Nếu token hết hạn (401) khi đang trong trang quản trị thì đẩy về trang đăng nhập admin
apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (error instanceof AxiosError && error.response?.status === 401 && typeof window !== "undefined") {
      const url = error.config?.url ?? "";
      const { pathname, search } = window.location;
      const inAdmin = pathname.startsWith("/admin") && pathname !== "/admin/login";
      if (inAdmin && !SKIP_401_REDIRECT.some((path) => url.startsWith(path))) {
        clearAccessToken();
        window.location.replace(`/admin/login?next=${encodeURIComponent(pathname + search)}`);
      }
    }
    return Promise.reject(error);
  },
);

export async function unwrap<T>(request: Promise<{ data: ApiResponse<T> }>): Promise<T> {
  const res = await request;
  return res.data.data;
}

export function getErrorMessage(error: unknown, fallback = "Đã xảy ra lỗi"): string {
  if (error instanceof AxiosError) {
    const body = error.response?.data as Partial<ApiResponse<unknown>> | undefined;
    if (body?.data && typeof body.data === "object") {
      const fieldErrors = Object.values(body.data as Record<string, string>);
      if (fieldErrors.length > 0) return fieldErrors.join(", ");
    }
    if (body?.message) return body.message;
    if (!error.response) return "Không kết nối được tới server";
  }
  return fallback;
}
