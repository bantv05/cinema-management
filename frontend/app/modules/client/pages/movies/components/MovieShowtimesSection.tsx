"use client";

import { useRouter } from "next/navigation";
import { Film, Building2, MapPin, Clock } from "lucide-react";
import Loading from "@/app/modules/client/components/Loading";
import type { Showtime } from "@/services/showtimeApi";

export interface DateTabItem {
  dateStr: string;
  label: string;
  subLabel: string;
  isToday: boolean;
}

interface MovieShowtimesSectionProps {
  upcomingDates: DateTabItem[];
  selectedDate: string;
  onSelectDate: (dateStr: string) => void;
  showtimesByCinema: Array<{
    cinemaId: number;
    cinemaName: string;
    cinemaAddress?: string | null;
    showtimes: Showtime[];
  }>;
  loadingShowtimes: boolean;
}

function formatTimeHHmm(isoString: string): string {
  try {
    const d = new Date(isoString);
    if (!isNaN(d.getTime())) {
      const hh = String(d.getHours()).padStart(2, "0");
      const mm = String(d.getMinutes()).padStart(2, "0");
      return `${hh}:${mm}`;
    }
    const t = isoString.split("T")[1];
    return t ? t.slice(0, 5) : isoString;
  } catch {
    return isoString;
  }
}

export default function MovieShowtimesSection({
  upcomingDates,
  selectedDate,
  onSelectDate,
  showtimesByCinema,
  loadingShowtimes,
}: MovieShowtimesSectionProps) {
  const router = useRouter();

  return (
    <section
      id="showtimes-section"
      className="rounded-2xl border border-[#2e2a24] bg-[#1a1814] p-6 sm:p-8 space-y-6 shadow-xl"
    >
      <div className="flex items-center justify-between border-b border-[#2e2a24] pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ff7218]/15 text-[#ff7218]">
            <Film className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-white uppercase tracking-wider">
              LỊCH CHIẾU
            </h2>
            <p className="text-xs text-[#8e8a84]">
              Chọn ngày và suất chiếu phù hợp để đặt vé
            </p>
          </div>
        </div>
      </div>

      <div className="relative">
        <div className="flex items-center gap-2.5 overflow-x-auto pb-2 scrollbar-none">
          {upcomingDates.map((d) => {
            const isSelected = d.dateStr === selectedDate;
            return (
              <button
                key={d.dateStr}
                type="button"
                onClick={() => onSelectDate(d.dateStr)}
                className={`flex flex-col items-center justify-center min-w-[96px] sm:min-w-[105px] py-2.5 px-3 rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? "bg-[#ff7218] border-[#ff7218] text-white shadow-md shadow-[#ff7218]/30 font-bold"
                    : "border-[#302c26] bg-[#22201c] text-[#b8b3ab] hover:border-[#ff7218]/50 hover:text-white"
                }`}
              >
                {d.isToday ? (
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-black uppercase tracking-wider mb-0.5 ${
                      isSelected ? "bg-white text-[#ff7218]" : "bg-[#ff7218]/20 text-[#ff7218]"
                    }`}
                  >
                    Hôm nay
                  </span>
                ) : (
                  <span className="text-[11px] font-semibold">{d.label}</span>
                )}
                <span className="text-sm sm:text-base font-extrabold">{d.subLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {loadingShowtimes ? (
        <div className="py-12 flex justify-center">
          <Loading text="Đang tải lịch chiếu..." size="md" />
        </div>
      ) : showtimesByCinema.length > 0 ? (
        <div className="space-y-5 pt-1">
          {showtimesByCinema.map((group) => (
            <div
              key={`${group.cinemaId}-${group.cinemaName}`}
              className="rounded-xl border border-[#2e2a24] bg-[#22201c] p-5 space-y-4 shadow-sm"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-[#2e2a24] pb-3 gap-2">
                <div className="flex items-center gap-2 text-base font-bold text-white">
                  <Building2 className="h-4 w-4 text-[#ff7218] shrink-0" />
                  <span>{group.cinemaName}</span>
                </div>
                {group.cinemaAddress && (
                  <div className="flex items-center gap-1.5 text-xs text-[#8e8a84]">
                    <MapPin className="h-3.5 w-3.5 text-[#ff7218] shrink-0" />
                    <span>{group.cinemaAddress}</span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-3">
                {group.showtimes.map((st) => {
                  const now = new Date();
                  const startTime = new Date(st.startTime);
                  const endTime = st.endTime ? new Date(st.endTime) : null;
                  const isPast =
                    (endTime ? endTime <= now : false) ||
                    startTime < now ||
                    st.status === "FINISHED";
                  const isCancelled = st.status === "CANCELLED";
                  const isFull =
                    st.availableSeats !== undefined && st.availableSeats <= 0;

                  if (isPast) {
                    return (
                      <div
                        key={st.id}
                        title="Suất chiếu đã qua"
                        className="flex flex-col items-center justify-center rounded-xl border border-[#302c26]/40 bg-[#1a1814] px-4 py-2 min-w-[100px] text-center opacity-40 cursor-not-allowed"
                      >
                        <span className="text-base font-bold text-[#8e8a84] line-through">
                          {formatTimeHHmm(st.startTime)}
                        </span>
                        <span className="text-[10px] text-[#8e8a84]">
                          {st.roomName} • Đã qua
                        </span>
                      </div>
                    );
                  }

                  if (isCancelled) {
                    return (
                      <div
                        key={st.id}
                        title="Suất chiếu đã bị hủy"
                        className="flex flex-col items-center justify-center rounded-xl border border-red-900/30 bg-red-950/10 px-4 py-2 min-w-[100px] text-center opacity-40 cursor-not-allowed"
                      >
                        <span className="text-base font-bold text-red-400 line-through">
                          {formatTimeHHmm(st.startTime)}
                        </span>
                        <span className="text-[10px] text-red-400">
                          {st.roomName} • Hủy
                        </span>
                      </div>
                    );
                  }

                  if (isFull) {
                    return (
                      <div
                        key={st.id}
                        title="Suất chiếu đã hết vé"
                        className="flex flex-col items-center justify-center rounded-xl border border-rose-900/40 bg-rose-950/20 px-4 py-2 min-w-[100px] text-center opacity-70 cursor-not-allowed"
                      >
                        <span className="text-base font-bold text-rose-300">
                          {formatTimeHHmm(st.startTime)}
                        </span>
                        <span className="text-[10px] text-rose-400 font-medium">
                          {st.roomName} • Hết vé
                        </span>
                      </div>
                    );
                  }

                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => router.push(`/booking/${st.id}`)}
                      className="group flex flex-col items-center justify-center rounded-xl border border-[#36322b] bg-[#1a1814] px-4 py-2 min-w-[100px] text-center transition hover:border-[#ff7218] hover:bg-[#ff7218]/15 cursor-pointer shadow-sm active:scale-95"
                    >
                      <span className="text-base font-bold text-white group-hover:text-[#ff7218] transition">
                        {formatTimeHHmm(st.startTime)}
                      </span>
                      <span className="text-[11px] text-[#8e8a84] group-hover:text-white transition">
                        {st.roomName}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-[#2e2a24] bg-[#22201c] py-12 px-4 text-center space-y-2">
          <Clock className="h-8 w-8 text-[#ff7218]/60 mx-auto mb-1" />
          <p className="text-sm font-bold text-white">
            Hiện chưa có suất chiếu cho ngày đã chọn.
          </p>
          <p className="text-xs text-[#8e8a84]">
            Vui lòng chọn ngày chiếu khác để tiếp tục đặt vé.
          </p>
        </div>
      )}
    </section>
  );
}
