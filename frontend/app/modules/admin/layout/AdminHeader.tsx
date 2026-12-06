"use client";

import Avatar from "@mui/material/Avatar";
import IconButton from "@mui/material/IconButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import { LogOut, Menu as MenuIcon } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useState, type MouseEvent } from "react";
import { clearAccessToken } from "@/lib/auth/tokenStorage";
import type { AuthUser } from "@/services/authApi";
import { findActiveMenuItem } from "./adminMenu";

interface AdminHeaderProps {
  user: AuthUser;
  onOpenSidebar: () => void;
}

export default function AdminHeader({ user, onOpenSidebar }: AdminHeaderProps) {
  const displayName = user.fullName || user.email;
  const pathname = usePathname();
  const router = useRouter();
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);

  const title = findActiveMenuItem(pathname)?.label ?? "Quản trị";

  const handleLogout = () => {
    setAnchorEl(null);
    clearAccessToken();
    router.replace("/admin/login");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-10 flex h-16 shrink-0 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
      <div className="lg:hidden">
        <IconButton aria-label="Mở menu" onClick={onOpenSidebar} edge="start">
          <MenuIcon className="h-5 w-5" />
        </IconButton>
      </div>

      <h1 className="flex-1 truncate text-lg font-semibold text-slate-900">{title}</h1>

      <button
        type="button"
        onClick={(event: MouseEvent<HTMLButtonElement>) => setAnchorEl(event.currentTarget)}
        aria-haspopup="menu"
        aria-expanded={anchorEl ? "true" : undefined}
        className="flex items-center gap-2 rounded-full py-1 pl-1 pr-3 hover:bg-slate-100"
      >
        <Avatar src={user.avatarUrl ?? undefined} sx={{ width: 32, height: 32, bgcolor: "primary.main", fontSize: 14 }}>
          {(displayName[0] ?? "A").toUpperCase()}
        </Avatar>
        <span className="hidden text-left leading-tight sm:block">
          <span className="block text-sm font-medium text-slate-900">{displayName}</span>
          <span className="block text-xs text-slate-500">{user.email}</span>
        </span>
      </button>

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <MenuItem onClick={handleLogout}>
          <ListItemIcon>
            <LogOut className="h-4 w-4" />
          </ListItemIcon>
          Đăng xuất
        </MenuItem>
      </Menu>
    </header>
  );
}
