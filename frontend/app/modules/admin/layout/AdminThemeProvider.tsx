"use client";

import { createTheme, ThemeProvider } from "@mui/material/styles";
import type { ReactNode } from "react";

const adminTheme = createTheme({
  palette: {
    mode: "light",
    primary: { main: "#4f46e5" },
    secondary: { main: "#7c3aed" },
    background: { default: "#f8fafc", paper: "#ffffff" },
  },
  shape: { borderRadius: 8 },
  typography: { fontFamily: "var(--font-geist-sans), Arial, Helvetica, sans-serif" },
  components: {
    MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { textTransform: "none" } } },
  },
});

export default function AdminThemeProvider({ children }: { children: ReactNode }) {
  return <ThemeProvider theme={adminTheme}>{children}</ThemeProvider>;
}
