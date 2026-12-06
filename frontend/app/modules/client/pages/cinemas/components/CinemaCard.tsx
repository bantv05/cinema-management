"use client";

import Link from "next/link";
import { MapPin, Phone, Ticket, Navigation, Sparkles } from "lucide-react";
import type { Cinema } from "@/services/cinemaApi";
import { getCoordinates } from "../CinemasPage";

interface CinemaCardProps {
  cinema: Cinema;
  isSelected: boolean;
  onSelect: (cinema: Cinema) => void;
}

export default function CinemaCard({
  cinema,
  isSelected,
  onSelect,
}: CinemaCardProps) {
  const [lat, lng] = getCoordinates(cinema);
  const googleMapsDirectionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

  return (
    <div
      onClick={() => onSelect(cinema)}
      className={`group relative cursor-pointer rounded-2xl p-4 sm:p-5 transition-all duration-300 select-none ${
        isSelected
          ? "border-2 border-[#ff7218] bg-[#22201c] shadow-xl shadow-black/60 ring-1 ring-[#ff7218]/30"
          : "border border-[#38342e]/80 bg-[#22201c]/90 hover:border-[#ff7218]/50 hover:bg-[#282520] hover:shadow-lg"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1 rounded-md bg-[#ff7218]/15 px-2 py-0.5 text-[11px] font-bold text-[#ff7218]">
              <Sparkles className="h-3 w-3" />
              <span>Cinemê Theater</span>
            </span>
            {cinema.city && (
              <span className="text-[11px] font-medium text-[#8c867c]">
                • {cinema.city}
              </span>
            )}
          </div>
          <h3
            className={`text-base sm:text-lg font-bold leading-snug transition-colors line-clamp-2 ${
              isSelected
                ? "text-[#ff7218]"
                : "text-[#fefdfc] group-hover:text-[#ff7218]"
            }`}
          >
            {cinema.name}
          </h3>
        </div>

        {isSelected && (
          <span className="shrink-0 flex items-center gap-1.5 rounded-full bg-[#ff7218]/20 px-2.5 py-1 text-[11px] font-semibold text-[#ff7218]">
            <span className="h-2 w-2 rounded-full bg-[#ff7218] animate-pulse" />
            <span className="hidden sm:inline">Đang xem</span>
          </span>
        )}
      </div>

      <div className="mt-3 space-y-2 border-t border-[#38342e]/60 pt-3 text-xs">
        <div className="flex items-start gap-2 text-[#b8b3ab]">
          <MapPin className="h-4 w-4 shrink-0 text-[#ff7218] mt-0.5" />
          <span className="leading-relaxed line-clamp-2">{cinema.address}</span>
        </div>

        {cinema.hotline && (
          <div className="flex items-center gap-2 text-[#b8b3ab]">
            <Phone className="h-3.5 w-3.5 shrink-0 text-[#ff7218]" />
            <span>
              Hotline: <strong className="text-white font-medium">{cinema.hotline}</strong>
            </span>
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center gap-2 pt-1" onClick={(e) => e.stopPropagation()}>
        <Link
          href={`/showtimes?cinemaId=${cinema.id}`}
          className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#ea580c] to-[#ff7218] py-2 px-3 text-xs font-bold text-white shadow-md shadow-[#ff7218]/20 transition-all hover:from-[#d94e07] hover:to-[#e06413] active:scale-98"
        >
          <Ticket className="h-3.5 w-3.5" />
          <span>Xem Lịch Chiếu</span>
        </Link>

        <a
          href={googleMapsDirectionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-1.5 rounded-xl border border-[#38342e] bg-[#282520] px-3 py-2 text-xs font-semibold text-[#fefdfc] transition hover:border-[#ff7218] hover:text-[#ff7218] hover:bg-[#322f29]"
          title="Mở Google Maps chỉ đường"
        >
          <Navigation className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Chỉ đường</span>
        </a>
      </div>
    </div>
  );
}
