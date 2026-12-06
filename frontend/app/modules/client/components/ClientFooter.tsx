"use client";

import Link from "next/link";
import { Film, Phone, Mail, MapPin, Heart } from "lucide-react";

interface ClientFooterProps {
  lang?: "vi" | "en";
}

const FOOTER_TEXT = {
  vi: {
    about: "GIỚI THIỆU",
    aboutItems: [
      { label: "Về Chúng Tôi", href: "#about" },
      { label: "Thỏa Thuận Sử Dụng", href: "#terms" },
      { label: "Quy Chế Hoạt Động", href: "#regulations" },
      { label: "Chính Sách Bảo Mật", href: "#privacy" },
    ],
    cinema: "GÓC ĐIỆN ẢNH",
    cinemaItems: [
      { label: "Thể Loại Phim", href: "/movies" },
      { label: "Bình Luận Phim", href: "#reviews" },
      { label: "Blog Điện Ảnh", href: "#blog" },
      { label: "Phim Đang Chiếu", href: "/movies" },
    ],
    support: "HỖ TRỢ",
    supportItems: [
      { label: "Góp Ý & Khiếu Nại", href: "#feedback" },
      { label: "Bảng Giá Vé & Rạp", href: "/cinemas" },
      { label: "Quy Định Đặt Vé", href: "#rules" },
      { label: "Câu Hỏi Thường Gặp (FAQ)", href: "#faq" },
    ],
    company: "CÔNG TY TNHH CINEMAS VIỆT NAM",
    address: "Hà Nội • Đà Nẵng • TP. Hồ Chí Minh",
    phone: "1900 6868 (8:00 - 22:00)",
    email: "support@cineme.vn",
    copyright: "All rights reserved.",
  },
  en: {
    about: "ABOUT US",
    aboutItems: [
      { label: "About Us", href: "#about" },
      { label: "Terms of Use", href: "#terms" },
      { label: "Regulations", href: "#regulations" },
      { label: "Privacy Policy", href: "#privacy" },
    ],
    cinema: "CINEMA CORNER",
    cinemaItems: [
      { label: "Movie Genres", href: "/movies" },
      { label: "Reviews", href: "#reviews" },
      { label: "Blog", href: "#blog" },
      { label: "Now Showing", href: "/movies" },
    ],
    support: "SUPPORT",
    supportItems: [
      { label: "Feedback", href: "#feedback" },
      { label: "Ticket Prices", href: "/cinemas" },
      { label: "Booking Rules", href: "#rules" },
      { label: "FAQ", href: "#faq" },
    ],
    company: "CINEMAS VIETNAM CO., LTD",
    address: "Hanoi • Da Nang • Ho Chi Minh City",
    phone: "1900 6868 (8:00am - 10:00pm)",
    email: "support@cineme.vn",
    copyright: "All rights reserved.",
  },
};

export default function ClientFooter({ lang = "vi" }: ClientFooterProps) {
  const t = FOOTER_TEXT[lang] || FOOTER_TEXT.vi;

  return (
    <footer className="border-t border-[#3d3933] bg-[#1a1916] text-[#b8b3ab]">
      <div className="mx-auto max-w-7xl px-4 pt-14 pb-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 pb-10 border-b border-[#3d3933]/60 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <h4 className="text-sm font-bold tracking-wider text-[#fefdfc] uppercase">
              {t.about}
            </h4>
            <ul className="mt-4 flex flex-col gap-2.5 text-xs">
              {t.aboutItems.map((item) => (
                <li key={item.label}>
                  <Link href={item.href} className="transition hover:text-[#ff7218]">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold tracking-wider text-[#fefdfc] uppercase">
              {t.cinema}
            </h4>
            <ul className="mt-4 flex flex-col gap-2.5 text-xs">
              {t.cinemaItems.map((item) => (
                <li key={item.label}>
                  <Link href={item.href} className="transition hover:text-[#ff7218]">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold tracking-wider text-[#fefdfc] uppercase">
              {t.support}
            </h4>
            <ul className="mt-4 flex flex-col gap-2.5 text-xs">
              {t.supportItems.map((item) => (
                <li key={item.label}>
                  <Link href={item.href} className="transition hover:text-[#ff7218]">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col items-start lg:items-center text-left lg:text-center">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ff7218] text-white">
                <Film className="h-5 w-5" />
              </div>
              <span className="text-2xl font-black text-[#fefdfc]">
                Cinem<span className="text-[#ff7218]">ê</span>
              </span>
            </Link>

            <p className="mt-2 text-xs text-[#b8b3ab]">
              {lang === "vi" ? "Trải nghiệm rạp chiếu đẳng cấp" : "Premium Cinema Experience"}
            </p>

            <div className="mt-4 flex items-center gap-2.5">
              <span className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#3d3933] bg-[#24221e] text-xs font-bold text-[#fefdfc] transition hover:border-[#ff7218] hover:text-[#ff7218]">
                FB
              </span>
              <span className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#3d3933] bg-[#24221e] text-xs font-bold text-[#fefdfc] transition hover:border-[#ff7218] hover:text-[#ff7218]">
                YT
              </span>
              <span className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#3d3933] bg-[#24221e] text-xs font-bold text-[#fefdfc] transition hover:border-[#ff7218] hover:text-[#ff7218]">
                IG
              </span>
              <span className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#3d3933] bg-[#24221e] text-xs font-bold text-[#fefdfc] transition hover:border-[#ff7218] hover:text-[#ff7218]">
                TT
              </span>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-4 text-xs sm:flex-row sm:items-center">
          <div>
            <p className="font-bold text-[#fefdfc]">{t.company}</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-[#b8b3ab]">
              <MapPin className="h-3.5 w-3.5 text-[#ff7218]" />
              <span>{t.address}</span>
            </p>
          </div>

          <div className="flex flex-col gap-1 sm:items-end">
            <span className="flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-[#ff7218]" />
              <span>Hotline: <strong className="text-[#fefdfc]">{t.phone}</strong></span>
            </span>
            <span className="flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5 text-[#ff7218]" />
              <span>Email: <strong className="text-[#fefdfc]">{t.email}</strong></span>
            </span>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-[#3d3933]/40 pt-4 text-[11px] text-[#b8b3ab]/70 sm:flex-row">
          <p>© {new Date().getFullYear()} Cinemê Cinema Booking. {t.copyright}</p>
          <p className="flex items-center gap-1">
            Phát triển với <Heart className="h-3 w-3 fill-[#ff7218] text-[#ff7218]" /> cho đồ án tốt nghiệp
          </p>
        </div>
      </div>
    </footer>
  );
}
