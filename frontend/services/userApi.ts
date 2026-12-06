import { apiClient, unwrap, type ApiResponse, type PageResponse } from "@/lib/apiClient";
import type { UserRole } from "@/lib/auth/session";

export type UserStatus = "ACTIVE" | "LOCKED";
export type UserProvider = "LOCAL" | "GOOGLE";

export const USER_ROLE_LABEL: Record<UserRole, string> = {
  ADMIN: "Quản trị viên (ADMIN)",
  STAFF: "Nhân viên rạp (STAFF)",
  CUSTOMER: "Khách hàng (CUSTOMER)",
};

export const USER_ROLE_BADGE: Record<
  UserRole,
  { label: string; bg: string; text: string; border: string }
> = {
  ADMIN: {
    label: "Quản trị viên",
    bg: "bg-purple-50",
    text: "text-purple-700",
    border: "border-purple-200",
  },
  STAFF: {
    label: "Nhân viên",
    bg: "bg-sky-50",
    text: "text-sky-700",
    border: "border-sky-200",
  },
  CUSTOMER: {
    label: "Khách hàng",
    bg: "bg-slate-100",
    text: "text-slate-700",
    border: "border-slate-200",
  },
};

export const USER_STATUS_LABEL: Record<UserStatus, string> = {
  ACTIVE: "Đang hoạt động",
  LOCKED: "Đã khóa",
};

export const USER_STATUS_BADGE: Record<
  UserStatus,
  { label: string; bg: string; text: string; border: string; dot: string }
> = {
  ACTIVE: {
    label: "Đang hoạt động",
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-200",
    dot: "bg-emerald-500",
  },
  LOCKED: {
    label: "Đã khóa",
    bg: "bg-rose-50",
    text: "text-rose-700",
    border: "border-rose-200",
    dot: "bg-rose-500",
  },
};

export interface AdminUser {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  provider: UserProvider;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
  updatedAt?: string | null;
}

export interface AdminUserFilterParams {
  search?: string;
  role?: UserRole;
  status?: UserStatus;
  page?: number;
  size?: number;
}

export const userApiService = {
  async getAll(params?: AdminUserFilterParams): Promise<PageResponse<AdminUser>> {
    const cleanParams: Record<string, string | number> = {};
    if (params) {
      if (params.search?.trim()) cleanParams.search = params.search.trim();
      if (params.role) cleanParams.role = params.role;
      if (params.status) cleanParams.status = params.status;
      if (params.page !== undefined) cleanParams.page = params.page;
      if (params.size !== undefined) cleanParams.size = params.size;
    }
    return unwrap(apiClient.get<ApiResponse<PageResponse<AdminUser>>>("/admin/users", { params: cleanParams }));
  },

  async getById(id: number): Promise<AdminUser> {
    return unwrap(apiClient.get<ApiResponse<AdminUser>>(`/admin/users/${id}`));
  },

  async updateStatus(id: number, status: UserStatus): Promise<AdminUser> {
    return unwrap(apiClient.patch<ApiResponse<AdminUser>>(`/admin/users/${id}/status`, { status }));
  },

  async updateRole(id: number, role: UserRole): Promise<AdminUser> {
    return unwrap(apiClient.patch<ApiResponse<AdminUser>>(`/admin/users/${id}/role`, { role }));
  },
};
