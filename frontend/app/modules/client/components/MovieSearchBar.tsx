"use client";

import { Search, X } from "lucide-react";

interface MovieSearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  totalFound?: number;
}

export default function MovieSearchBar({
  value,
  onChange,
  placeholder = "Tìm kiếm phim theo tên, diễn viên, đạo diễn...",
  totalFound,
}: MovieSearchBarProps) {
  return (
    <div className="w-full">
      <div className="relative flex items-center">
        <div className="pointer-events-none absolute left-4 flex items-center text-[#b8b3ab]">
          <Search className="h-5 w-5 text-[#ff7218]" />
        </div>

        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-xl border border-[#3d3933] bg-[#2d2a25] py-3.5 pl-12 pr-10 text-sm font-medium text-[#fefdfc] placeholder-[#b8b3ab] shadow-inner transition focus:border-[#ff7218] focus:bg-[#1e1c18] focus:outline-hidden"
        />

        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            title="Xóa tìm kiếm"
            className="absolute right-3.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#3d3933] text-[#b8b3ab] transition hover:bg-[#ff7218] hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {value.trim() && totalFound !== undefined && (
        <p className="mt-2 text-xs text-[#b8b3ab]">
          Kết quả tìm kiếm cho: <span className="font-bold text-[#ff7218]">&ldquo;{value}&rdquo;</span> ({totalFound} phim)
        </p>
      )}
    </div>
  );
}
