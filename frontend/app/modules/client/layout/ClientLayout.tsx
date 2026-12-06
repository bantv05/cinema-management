"use client";

import { useState, type ReactNode } from "react";
import ClientHeader from "../components/ClientHeader";
import ClientFooter from "../components/ClientFooter";

interface ClientLayoutProps {
  children: ReactNode;
}

export default function ClientLayout({ children }: ClientLayoutProps) {
  const [lang, setLang] = useState<"vi" | "en">("vi");

  return (
    <div className="client-theme flex min-h-screen flex-col bg-[#24221e] text-[#fefdfc] font-sans selection:bg-[#ff7218] selection:text-white">
      <ClientHeader lang={lang} onLangChange={setLang} />

      <main className="min-w-0 flex-1">{children}</main>

      <ClientFooter lang={lang} />
    </div>
  );
}
