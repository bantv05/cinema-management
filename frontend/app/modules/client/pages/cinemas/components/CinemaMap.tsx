"use client";

import { useState } from "react";
import Link from "next/link";
import {
  MapPin,
  ExternalLink,
  Navigation,
  Ticket,
  Building2,
  ShieldCheck,
} from "lucide-react";
import type { Cinema } from "@/services/cinemaApi";
import { getCoordinates, getIframeEmbedUrl } from "../CinemasPage";

interface CinemaMapProps {
  cinema: Cinema | null;
}

export default function CinemaMap({ cinema }: CinemaMapProps) {
  const [iframeLoading, setIframeLoading] = useState(true);

  if (!cinema) {
    return (
      <div className="flex h-[560px] w-full flex-col items-center justify-center rounded-2xl border border-[#38342e] bg-[#22201c] p-8 text-center text-[#8c867c]">
        <Building2 className="h-12 w-12 text-[#38342e]" />
        <h3 className="mt-3 text-base font-bold text-white">Chưa chọn cụm rạp</h3>
        <p className="mt-1 text-xs">Vui lòng chọn một rạp từ danh sách để xem vị trí bản đồ.</p>
      </div>
    );
  }

  const [lat, lng] = getCoordinates(cinema);
  const mapEmbedUrl = getIframeEmbedUrl(cinema);
  const externalGoogleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-1">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#ff7218]/15 text-[#ff7218]">
            <MapPin className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white">
              Bản Đồ Vị Trí
            </h2>
            <p className="text-xs text-[#8c867c]">
              Google Maps Embed chính hãng
            </p>
          </div>
        </div>

        <a
          href={externalGoogleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#38342e] bg-[#22201c] px-3.5 py-2 text-xs font-semibold text-[#fefdfc] transition hover:border-[#ff7218] hover:text-[#ff7218] hover:bg-[#282520] shadow-sm"
        >
          <span>Mở Google Maps</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      <div className="relative h-[480px] sm:h-[540px] lg:h-[580px] w-full overflow-hidden rounded-2xl border border-[#38342e] bg-[#1a1814] shadow-2xl">
        {iframeLoading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#22201c] text-[#8c867c] gap-3">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#ff7218] border-t-transparent" />
            <span className="text-xs">Đang tải Google Maps...</span>
          </div>
        )}

        <iframe
          key={`${cinema.id}-${cinema.latitude}-${cinema.longitude}`}
          title={`Google Maps - ${cinema.name}`}
          width="100%"
          height="100%"
          style={{
            border: 0,
            borderRadius: "1rem",
          }}
          loading="lazy"
          allowFullScreen
          referrerPolicy="no-referrer-when-downgrade"
          src={mapEmbedUrl}
          onLoad={() => setIframeLoading(false)}
        />
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#38342e]/80 bg-[#22201c] p-4 sm:p-5 text-xs shadow-lg">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h4 className="text-sm font-bold text-white">{cinema.name}</h4>
            <span className="inline-flex items-center gap-1 rounded bg-[#ff7218]/15 px-2 py-0.5 text-[10px] font-bold text-[#ff7218]">
              <ShieldCheck className="h-3 w-3" />
              <span>Chính Hãng</span>
            </span>
          </div>
          <p className="text-xs text-[#b8b3ab] leading-relaxed max-w-xl">
            {cinema.address} {cinema.city ? `(${cinema.city})` : ""}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href={`/showtimes?cinemaId=${cinema.id}`}
            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#ea580c] to-[#ff7218] py-2 px-3.5 text-xs font-bold text-white shadow-md shadow-[#ff7218]/20 transition hover:from-[#d94e07] hover:to-[#e06413]"
          >
            <Ticket className="h-3.5 w-3.5" />
            <span>Xem Suất Chiếu</span>
          </Link>
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 rounded-xl border border-[#38342e] bg-[#282520] px-3.5 py-2 text-xs font-semibold text-white transition hover:border-[#ff7218] hover:text-[#ff7218]"
          >
            <Navigation className="h-3.5 w-3.5" />
            <span>Chỉ Đường</span>
          </a>
        </div>
      </div>
    </div>
  );
}
