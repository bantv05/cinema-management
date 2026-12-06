"use client";

import { Search, Building2, MapPin, X } from "lucide-react";

interface CinemaHeaderProps {
  cities: string[];
  selectedCity: string;
  onSelectCity: (city: string) => void;
  searchKeyword: string;
  onSearchChange: (keyword: string) => void;
  totalCinemas: number;
  filteredCount: number;
}

export default function CinemaHeader({
  cities,
  selectedCity,
  onSelectCity,
  searchKeyword,
  onSearchChange,
  totalCinemas,
  filteredCount,
}: CinemaHeaderProps) {
  return (
    <div className="relative border-b border-[#38342e]/80 bg-gradient-to-b from-[#181613] via-[#201d19] to-[#181613] py-10 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#ff7218]">
              <Building2 className="h-4 w-4" />
              <span>Cinemê Theaters Network</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-[#fefdfc]">
              HỆ THỐNG CỤM RẠP
            </h1>
            <p className="text-xs sm:text-sm text-[#b8b3ab] max-w-2xl leading-relaxed">
              Trải nghiệm không gian điện ảnh đỉnh cao với hệ thống phòng chiếu hiện đại, âm thanh vòm sống động và chất lượng dịch vụ chuyên nghiệp.
            </p>
          </div>

          <div className="relative w-full md:w-80">
            <input
              type="text"
              value={searchKeyword}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Tìm theo tên rạp, địa chỉ..."
              className="w-full rounded-xl border border-[#38342e] bg-[#24221e] py-2.5 pl-10 pr-9 text-xs sm:text-sm text-white placeholder-[#8c867c] transition focus:border-[#ff7218] focus:outline-hidden focus:ring-1 focus:ring-[#ff7218]"
            />
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-[#8c867c]" />
            {searchKeyword && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                className="absolute right-3 top-3 text-[#8c867c] hover:text-white transition cursor-pointer"
                aria-label="Xóa tìm kiếm"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {cities.length > 0 && (
          <div className="mt-7 flex flex-wrap items-center gap-2 border-t border-[#38342e]/60 pt-4">
            <button
              type="button"
              onClick={() => onSelectCity("ALL")}
              className={`rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-bold transition cursor-pointer ${
                selectedCity === "ALL"
                  ? "bg-[#ff7218] text-white shadow-md shadow-[#ff7218]/30"
                  : "bg-[#24221e] text-[#b8b3ab] border border-[#38342e]/60 hover:border-[#ff7218]/40 hover:text-white"
              }`}
            >
              Tất cả khu vực ({totalCinemas})
            </button>

            {cities.map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => onSelectCity(city)}
                className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition cursor-pointer ${
                  selectedCity === city
                    ? "bg-[#ff7218] text-white shadow-md shadow-[#ff7218]/30"
                    : "bg-[#24221e] text-[#b8b3ab] border border-[#38342e]/60 hover:border-[#ff7218]/40 hover:text-white"
                }`}
              >
                <MapPin className="h-3 w-3" />
                <span>{city}</span>
              </button>
            ))}

            <div className="ml-auto hidden sm:block text-xs text-[#8c867c]">
              Hiển thị <span className="font-bold text-white">{filteredCount}</span> rạp
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
