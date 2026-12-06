import { apiClient, unwrap, type ApiResponse } from "@/lib/apiClient";
import type { UserRole } from "@/lib/auth/session";

export interface AuthUser {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  provider: "LOCAL" | "GOOGLE";
  role: UserRole;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
  user: AuthUser;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
}

export interface GoogleLoginRequest {
  idToken: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export const authApiService = {
  // Đăng nhập bằng email và mật khẩu
  login: (body: LoginRequest) =>
    unwrap(apiClient.post<ApiResponse<AuthResponse>>("/auth/login", body)),

  // Đăng ký tài khoản mới
  register: (body: RegisterRequest) =>
    unwrap(apiClient.post<ApiResponse<AuthResponse>>("/auth/register", body)),

  // Đăng nhập bằng Google ID token
  loginWithGoogle: (body: GoogleLoginRequest) =>
    unwrap(apiClient.post<ApiResponse<AuthResponse>>("/auth/google", body)),

  // Đổi refresh token lấy cặp token mới
  refresh: (body: RefreshTokenRequest) =>
    unwrap(apiClient.post<ApiResponse<AuthResponse>>("/auth/refresh", body)),

  // Đăng xuất
  logout: (body: RefreshTokenRequest) =>
    unwrap(apiClient.post<ApiResponse<null>>("/auth/logout", body)),

  // Lấy thông tin tài khoản hiện tại
  me: () => unwrap(apiClient.get<ApiResponse<AuthUser>>("/auth/me")),
};
