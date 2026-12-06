"use client";

import { useState, useEffect, useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
  Film,
  Menu,
  X,
  User,
  LogOut,
  ShieldCheck,
  Search,
  Globe,
  ChevronDown,
  UserCircle,
} from "lucide-react";
import {
  getAccessToken,
  getRefreshToken,
  getStoredUser,
  clearAllAuth,
} from "@/lib/auth/tokenStorage";
import { getSessionFromToken, type Session } from "@/lib/auth/session";
import { authApiService, type AuthUser } from "@/services/authApi";
import ClientNavigation from "./ClientNavigation";
import AuthModal from "./AuthModal";
import { notify } from "./Notification";

interface ClientHeaderProps {
  lang: "vi" | "en";
  onLangChange?: (lang: "vi" | "en") => void;
}

let cachedToken: string | null = null;
let cachedSession: Session | null = null;

function getClientSessionSnapshot(): Session | null {
  const token = getAccessToken();
  if (token === cachedToken) {
    return cachedSession;
  }
  cachedToken = token;
  cachedSession = getSessionFromToken(token);
  return cachedSession;
}

function subscribeSession(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("userDataUpdated", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("userDataUpdated", callback);
    window.removeEventListener("storage", callback);
  };
}

export default function ClientHeader({
  lang = "vi",
  onLangChange,
}: ClientHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<"login" | "register">("login");
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);

  const langRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  const router = useRouter();
  const pathname = usePathname();
  const isHeroPage = pathname === "/" || (pathname?.startsWith("/movies/") && pathname !== "/movies");

  const session = useSyncExternalStore(
    subscribeSession,
    getClientSessionSnapshot,
    () => null,
  );

  useEffect(() => {
    const syncUser = () => {
      setCurrentUser(getStoredUser<AuthUser>());
    };
    syncUser();

    window.addEventListener("userDataUpdated", syncUser);
    window.addEventListener("storage", syncUser);
    return () => {
      window.removeEventListener("userDataUpdated", syncUser);
      window.removeEventListener("storage", syncUser);
    };
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(event.target as Node)) {
        setLangDropdownOpen(false);
      }
      if (userRef.current && !userRef.current.contains(event.target as Node)) {
        setUserDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    const rt = getRefreshToken();
    if (rt) {
      try {
        await authApiService.logout({ refreshToken: rt });
      } catch {
      }
    }
    clearAllAuth();
    setCurrentUser(null);
    setUserDropdownOpen(false);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("userDataUpdated"));
    }
    notify.info("Đã đăng xuất", "Hẹn gặp lại bạn tại Cinemê!");
    router.refresh();
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/movies?keyword=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <header
      className={`transition-all duration-300 ${
        isHeroPage
          ? `fixed top-0 left-0 right-0 z-40 w-full ${
              mobileOpen || isScrolled
                ? "border-b border-[#3d3933] bg-[#1a1916]/95 shadow-2xl backdrop-blur-md"
                : "border-b border-transparent bg-gradient-to-b from-black/85 via-black/40 to-transparent"
            }`
          : `sticky top-0 z-40 w-full ${
              isScrolled
                ? "border-b border-[#3d3933] bg-[#1a1916]/95 shadow-2xl backdrop-blur-md"
                : "border-b border-[#3d3933]/40 bg-[#24221e]/95 backdrop-blur-xs"
            }`
      }`}
    >
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3 transition hover:opacity-95">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#ff7218] to-[#e06413] text-white shadow-lg shadow-[#ff7218]/30">
            <Film className="h-6 w-6" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-black tracking-tight text-[#fefdfc]">
                Cinem<span className="text-[#ff7218]">ê</span>
              </span>
            </div>
            <span className="text-[10px] font-semibold tracking-wider text-[#b8b3ab]">
              {lang === "vi" ? "Xem là mê." : "Watch and love."}
            </span>
          </div>
        </Link>

        <div className="hidden md:block">
          <ClientNavigation lang={lang} />
        </div>

        <div className="hidden items-center gap-4 md:flex">
          <div className="relative">
            {searchOpen ? (
              <form onSubmit={handleSearchSubmit} className="flex items-center">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={lang === "vi" ? "Tìm tên phim..." : "Search movies..."}
                  autoFocus
                  className="w-48 rounded-lg border border-[#ff7218] bg-[#1a1916] px-3 py-1.5 text-xs text-white placeholder-[#b8b3ab] focus:outline-hidden"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="ml-1 p-1 text-[#b8b3ab] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                title={lang === "vi" ? "Tìm kiếm phim" : "Search"}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#3d3933] bg-[#2d2a25] text-[#b8b3ab] transition hover:border-[#ff7218] hover:text-[#ff7218]"
              >
                <Search className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="relative" ref={langRef}>
            <button
              type="button"
              onClick={() => setLangDropdownOpen(!langDropdownOpen)}
              className="flex items-center gap-1.5 rounded-lg border border-[#3d3933] bg-[#2d2a25]/80 px-2.5 py-1.5 text-xs font-bold text-[#fefdfc] transition hover:border-[#ff7218] hover:text-[#ff7218]"
            >
              {lang === "vi" ? (
                <span className="flex h-3.5 w-4 items-center justify-center rounded-xs bg-red-600 text-[9px] text-amber-300 font-bold leading-none shadow-xs">
                  ★
                </span>
              ) : (
                <Globe className="h-3.5 w-3.5 text-[#ff7218]" />
              )}
              <span>{lang === "vi" ? "VIE" : "ENG"}</span>
              <ChevronDown className="h-3 w-3 text-[#b8b3ab]" />
            </button>

            {langDropdownOpen && (
              <div className="absolute right-0 mt-2 w-28 overflow-hidden rounded-lg border border-[#3d3933] bg-[#2d2a25] py-1 shadow-xl">
                <button
                  type="button"
                  onClick={() => {
                    onLangChange?.("vi");
                    setLangDropdownOpen(false);
                  }}
                  className={`flex w-full items-center justify-between px-3 py-1.5 text-xs font-semibold ${
                    lang === "vi" ? "bg-[#ff7218]/15 text-[#ff7218]" : "text-[#fefdfc] hover:bg-[#3d3933]"
                  }`}
                >
                  <span>Tiếng Việt</span>
                  <span className="text-[10px] text-[#b8b3ab]">VI</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onLangChange?.("en");
                    setLangDropdownOpen(false);
                  }}
                  className={`flex w-full items-center justify-between px-3 py-1.5 text-xs font-semibold ${
                    lang === "en" ? "bg-[#ff7218]/15 text-[#ff7218]" : "text-[#fefdfc] hover:bg-[#3d3933]"
                  }`}
                >
                  <span>English</span>
                  <span className="text-[10px] text-[#b8b3ab]">EN</span>
                </button>
              </div>
            )}
          </div>

          {session ? (
            <div className="relative" ref={userRef}>
              <button
                type="button"
                onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                className="flex items-center gap-2 text-white hover:text-[#ff7218] transition cursor-pointer"
              >
                <span className="text-sm font-medium">
                  {currentUser?.fullName || session.email.split("@")[0]}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[#b8b3ab]" />
              </button>

              {userDropdownOpen && (
                <div className="absolute right-0 mt-2 w-52 overflow-hidden rounded-lg border border-gray-400/20 bg-[#24221e] p-2 shadow-2xl z-50">
                  <div className="border-b border-gray-600 px-3 py-2 text-xs">
                    <p className="font-medium text-white">
                      {currentUser?.fullName || session.email}
                    </p>
                    <p className="text-[10px] text-[#b8b3ab] truncate">{session.email}</p>
                    <span className="mt-1 inline-block rounded bg-[#ff7218]/20 px-1.5 py-0.5 text-[9px] font-semibold text-[#ff7218]">
                      {session.role}
                    </span>
                  </div>

                  <Link
                    href="/portfolio"
                    onClick={() => setUserDropdownOpen(false)}
                    className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs font-medium text-white transition hover:bg-[#ff7218]/10 mt-1"
                  >
                    <UserCircle className="h-4 w-4 text-[#ff7218]" />
                    <span>Hồ sơ cá nhân & Vé đã đặt</span>
                  </Link>

                  {session.role === "ADMIN" && (
                    <Link
                      href="/admin"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs font-semibold text-amber-400 transition hover:bg-amber-400/10"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      <span>Cổng Quản trị Admin</span>
                    </Link>
                  )}

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs font-medium text-red-400 transition hover:bg-red-500/10 cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Đăng xuất</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              aria-label="User"
              title={lang === "vi" ? "Đăng nhập / Đăng ký" : "Login / Register"}
              onClick={() => {
                setAuthModalMode("login");
                setAuthModalOpen(true);
              }}
              className="text-white hover:text-[#ff7218] transition p-1 cursor-pointer"
            >
              <User className="h-6 w-6" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label={mobileOpen ? "Đóng menu" : "Mở menu"}
          className="rounded-lg border border-[#3d3933] bg-[#2d2a25] p-2 text-[#fefdfc] transition hover:text-[#ff7218] md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-b border-[#3d3933] bg-[#1a1916] px-4 pt-3 pb-6 md:hidden">
          <ClientNavigation
            lang={lang}
            mobile
            onItemClick={() => setMobileOpen(false)}
          />

          <div className="mt-3 flex items-center justify-between border-t border-[#3d3933] pt-3">
            <span className="text-xs text-[#b8b3ab]">Ngôn ngữ:</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onLangChange?.("vi")}
                className={`rounded px-2.5 py-1 text-xs font-bold ${
                  lang === "vi" ? "bg-[#ff7218] text-white" : "border border-[#3d3933] text-[#b8b3ab]"
                }`}
              >
                Tiếng Việt
              </button>
              <button
                type="button"
                onClick={() => onLangChange?.("en")}
                className={`rounded px-2.5 py-1 text-xs font-bold ${
                  lang === "en" ? "bg-[#ff7218] text-white" : "border border-[#3d3933] text-[#b8b3ab]"
                }`}
              >
                English
              </button>
            </div>
          </div>

          <div className="mt-4 pt-2">
            {session ? (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between rounded-lg border border-[#3d3933] bg-[#24221e] p-3 text-xs">
                  <div>
                    <span className="font-semibold text-white block">
                      {currentUser?.fullName || session.email}
                    </span>
                    <span className="text-[10px] text-[#b8b3ab]">{session.email}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="font-bold text-red-400 cursor-pointer"
                  >
                    Đăng xuất
                  </button>
                </div>
                <Link
                  href="/portfolio"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-[#3d3933] bg-[#24221e] py-2 text-xs font-semibold text-white transition hover:border-[#ff7218] hover:text-[#ff7218]"
                >
                  <UserCircle className="h-4 w-4 text-[#ff7218]" />
                  <span>Hồ sơ cá nhân & Vé đã đặt</span>
                </Link>
                {session.role === "ADMIN" && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-center gap-1.5 rounded-lg bg-amber-500 py-2 text-xs font-bold text-black"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>Trang Quản trị Admin</span>
                  </Link>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setAuthModalMode("login");
                  setAuthModalOpen(true);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#ff7218] py-2.5 text-xs font-bold text-white shadow-md cursor-pointer"
              >
                <User className="h-4 w-4" />
                <span>{lang === "vi" ? "Đăng nhập" : "Login"}</span>
              </button>
            )}
          </div>
        </div>
      )}

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        initialMode={authModalMode}
      />
    </header>
  );
}
