"use client";

import Drawer from "@mui/material/Drawer";
import { useState, type ReactNode } from "react";
import type { AuthUser } from "@/services/authApi";
import AdminHeader from "./AdminHeader";
import AdminSidebar from "./AdminSidebar";
import AdminThemeProvider from "./AdminThemeProvider";

const SIDEBAR_WIDTH = 264;

interface AdminShellProps {
  user: AuthUser;
  children: ReactNode;
}

export default function AdminShell({ user, children }: AdminShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <AdminThemeProvider>
      <div className="flex min-h-screen w-full bg-slate-50 text-slate-900">
        <aside
          className="sticky top-0 hidden h-screen shrink-0 border-r border-slate-200 lg:block"
          style={{ width: SIDEBAR_WIDTH }}
        >
          <AdminSidebar />
        </aside>

        <Drawer
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{ display: { lg: "none" }, "& .MuiDrawer-paper": { width: SIDEBAR_WIDTH } }}
        >
          <AdminSidebar onNavigate={() => setMobileOpen(false)} />
        </Drawer>

        <div className="flex min-w-0 flex-1 flex-col">
          <AdminHeader user={user} onOpenSidebar={() => setMobileOpen(true)} />
          <main className="min-w-0 flex-1">{children}</main>
        </div>
      </div>
    </AdminThemeProvider>
  );
}
