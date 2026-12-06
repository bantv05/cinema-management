"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

interface ClientNavigationProps {
  lang?: "vi" | "en";
  mobile?: boolean;
  onItemClick?: () => void;
}

const NAV_ITEMS = {
  vi: [
    { label: "Phim", href: "/movies" },
    { label: "Rạp", href: "/cinemas" },
    { label: "Suất chiếu", href: "/showtimes" },
  ],
  en: [
    { label: "Movies", href: "/movies" },
    { label: "Cinemas", href: "/cinemas" },
    { label: "Showtimes", href: "/showtimes" },
  ],
};

export default function ClientNavigation({
  lang = "vi",
  mobile = false,
  onItemClick,
}: ClientNavigationProps) {
  const pathname = usePathname();
  const items = NAV_ITEMS[lang] || NAV_ITEMS.vi;

  const isItemActive = (href: string) => {
    if (href === "/cinemas") {
      return pathname.startsWith("/cinemas") || pathname.startsWith("/theater");
    }
    return pathname.startsWith(href);
  };

  if (mobile) {
    return (
      <nav className="flex flex-col gap-1.5 py-2">
        {items.map((item) => {
          const isActive = isItemActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onItemClick}
              className={`rounded-lg px-3.5 py-2.5 text-sm font-semibold transition ${
                isActive
                  ? "bg-[#ff7218]/15 text-[#ff7218]"
                  : "text-[#fefdfc]/80 hover:bg-[#2d2a25] hover:text-[#fefdfc]"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav className="flex items-center gap-8">
      {items.map((item) => {
        const isActive = isItemActive(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`relative py-1 text-sm font-semibold tracking-wide transition duration-200 ${
              isActive
                ? "text-[#ff7218]"
                : "text-[#fefdfc]/85 hover:text-[#ff7218]"
            }`}
          >
            <span>{item.label}</span>
            {isActive && (
              <span className="absolute inset-x-0 -bottom-1 h-0.5 rounded-full bg-[#ff7218]" />
            )}
          </Link>
        );
      })}
    </nav>
  );
}
