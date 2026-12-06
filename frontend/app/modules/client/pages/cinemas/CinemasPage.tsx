"use client";

import { useEffect, useState, useMemo } from "react";
import { cinemaApiService, type Cinema } from "@/services/cinemaApi";
import { getErrorMessage } from "@/lib/apiClient";
import { Skeleton } from "@/app/modules/client/components/Loading";
import ErrorState from "@/app/modules/client/components/ErrorState";
import EmptyState from "@/app/modules/client/components/EmptyState";

export interface CinemaLocationConfig {
  id?: number;
  pattern: RegExp;
  coords: [number, number];
  embedUrl: string;
}

export const KNOWN_CINEMA_LOCATIONS: CinemaLocationConfig[] = [
  {
    id: 1,
    pattern: /556\s*núi\s*thành|566\s*núi\s*thành|dau/i,
    coords: [16.031839484642454, 108.21998647491624],
    embedUrl:
      "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3834.6478015616485!2d108.21998647491624!3d16.031839484642454!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x314219ee4c8cc031%3A0x8fd3cc8e2d8864b6!2zNTU2IE7DumkgVGjDoG5oLCBIw7JhIEPGsOG7nW5nLCDEkMOgIE7hurVuZywgVmnhu4d0IE5hbQ!5e0!3m2!1svi!2s!4v1795876571754!5m2!1svi!2s",
  },
  {
    id: 2,
    pattern: /319\s*núi\s*thành/i,
    coords: [16.04175928463372, 108.21911067491608],
    embedUrl:
      "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3834.456973138775!2d108.21911067491608!3d16.04175928463372!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x314219c27388266d%3A0xf28550e634560e13!2zMzE5IE7DumkgVGjDoG5oLCBIw7JhIEPGsOG7nW5nLCDEkMOgIE7hurVuZyA1NTAwMDAsIFZp4buHdCBOYW0!5e0!3m2!1svi!2s!4v1795876540109!5m2!1svi!2s",
  },
  {
    id: 4,
    pattern: /89\s*huy\s*cận|huy\s*cận|ct3/i,
    coords: [16.03304858464106, 108.21645077491569],
    embedUrl:
      "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3834.624548106165!2d108.21645077491569!3d16.03304858464106!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x314219edccd8bc2d%3A0x3caeebe5da1c5398!2zODkgSHV5IEPhuq1uLCBIw7JhIEPGsOG7nW5nLCDEkMOgIE7hurVuZywgVmnhu4d0IE5hbQ!5e0!3m2!1svi!2s!4v1795875763834!5m2!1svi!2s",
  },
];

export function getCoordinates(cinema: Cinema): [number, number] {
  if (!cinema) return [16.054407, 108.202167];

  const text = `${cinema.name} ${cinema.address} ${cinema.city || ""}`.toLowerCase();
  for (const item of KNOWN_CINEMA_LOCATIONS) {
    if ((item.id != null && cinema.id === item.id) || item.pattern.test(text)) {
      return item.coords;
    }
  }

  if (
    cinema.latitude != null &&
    cinema.longitude != null &&
    !isNaN(cinema.latitude) &&
    !isNaN(cinema.longitude) &&
    (cinema.latitude !== 0 || cinema.longitude !== 0)
  ) {
    return [cinema.latitude, cinema.longitude];
  }

  return [16.054407, 108.202167];
}

export function getIframeEmbedUrl(cinema: Cinema | null): string {
  if (!cinema) return "";

  const text = `${cinema.name} ${cinema.address} ${cinema.city || ""}`.toLowerCase();
  for (const item of KNOWN_CINEMA_LOCATIONS) {
    if ((item.id != null && cinema.id === item.id) || item.pattern.test(text)) {
      return item.embedUrl;
    }
  }

  const [lat, lng] = getCoordinates(cinema);
  return `https://maps.google.com/maps?q=${lat},${lng}&hl=vi&z=16&output=embed`;
}

export default function CinemasPage() {
  const [cinemas, setCinemas] = useState<Cinema[]>([]);
  const [selectedCinemaId, setSelectedCinemaId] = useState<number | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCinemas = () => {
    setLoading(true);
    setError(null);

    cinemaApiService
      .getAll("ACTIVE")
      .then((data: Cinema[]) => {
        const list = Array.isArray(data) && data.length > 0 ? data : [];
        if (list.length === 0) {
          return cinemaApiService.getAll();
        }
        return list;
      })
      .then((data: Cinema[]) => {
        const validList = Array.isArray(data) ? data : [];
        setCinemas(validList);
        if (validList.length > 0) {
          setSelectedCinemaId(validList[0].id);
        }
        setLoading(false);
      })
      .catch((err) => {
        setError(getErrorMessage(err, "Không thể tải danh sách cụm rạp từ máy chủ."));
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchCinemas();
  }, []);

  const selectedCinema = useMemo(() => {
    if (cinemas.length === 0) return null;
    if (selectedCinemaId != null) {
      const found = cinemas.find((c) => c.id === selectedCinemaId);
      if (found) return found;
    }
    return cinemas[0];
  }, [cinemas, selectedCinemaId]);

  const handleSelectCinema = (cinema: Cinema) => {
    setSelectedCinemaId(cinema.id);
  };

  const iframeEmbedUrl = getIframeEmbedUrl(selectedCinema);

  return (
    <div className="min-h-screen bg-[#181613] text-[#fefdfc] py-8 sm:py-10 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {loading && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-4 space-y-3">
              <Skeleton className="h-7 w-36 rounded-md mb-4" />
              {[1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="rounded-xl border border-[#38342e] bg-[#24221e] p-4 space-y-2"
                >
                  <Skeleton className="h-5 w-3/4 rounded-md" />
                  <Skeleton className="h-4 w-full rounded-md" />
                </div>
              ))}
            </div>
            <div className="lg:col-span-8 space-y-3">
              <Skeleton className="h-7 w-36 rounded-md mb-4" />
              <div className="h-[580px] w-full rounded-xl border border-[#38342e] bg-[#24221e] flex flex-col items-center justify-center gap-3">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#ff7218] border-t-transparent" />
                <span className="text-xs text-[#8c867c]">Đang tải bản đồ...</span>
              </div>
            </div>
          </div>
        )}

        {error && !loading && (
          <div className="py-12">
            <ErrorState
              title="Không thể tải danh sách cụm rạp"
              error={error}
              onRetry={fetchCinemas}
            />
          </div>
        )}

        {!loading && !error && cinemas.length === 0 && (
          <div className="py-16">
            <EmptyState
              title="Chưa có dữ liệu cụm rạp"
              message="Hệ thống chưa tìm thấy cụm rạp nào trong cơ sở dữ liệu."
              actionLabel="Thử lại"
              onAction={fetchCinemas}
            />
          </div>
        )}

        {!loading && !error && cinemas.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-4 space-y-4">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                Danh Sách Rạp
              </h2>

              <div className="flex flex-col gap-3">
                {cinemas.map((cinema) => {
                  const isSelected = selectedCinema?.id === cinema.id;

                  return (
                    <div
                      key={cinema.id}
                      onClick={() => handleSelectCinema(cinema)}
                      className={`cursor-pointer rounded-xl p-4 sm:p-5 transition select-none ${
                        isSelected
                          ? "border border-[#ff7218] bg-[#24221e] shadow-lg shadow-black/50"
                          : "border border-[#38342e] bg-[#24221e] hover:border-[#ff7218]/40 hover:bg-[#282622]"
                      }`}
                    >
                      <h3
                        className={`text-base font-bold transition-colors ${
                          isSelected ? "text-[#ff7218]" : "text-white"
                        }`}
                      >
                        {cinema.name}
                      </h3>

                      <p className="mt-1 text-xs sm:text-sm text-[#8c867c] leading-relaxed">
                        {cinema.address}
                      </p>

                      {isSelected && (
                        <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-[#ff7218]">
                          <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#ff7218]" />
                          <span>• Đang xem trên bản đồ</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-8 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                  Bản Đồ Vị Trí
                </h2>
                {selectedCinema && (
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      selectedCinema.name + " " + selectedCinema.address
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-[#ff7218] hover:underline"
                  >
                    Mở trên Google Maps ↗
                  </a>
                )}
              </div>

              <div className="relative h-[560px] sm:h-[600px] w-full rounded-xl overflow-hidden border border-[#38342e] bg-[#24221e] shadow-xl">
                <iframe
                  title={`Google Maps - ${selectedCinema?.name || "Cinema"}`}
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  loading="lazy"
                  allowFullScreen
                  referrerPolicy="no-referrer-when-downgrade"
                  src={iframeEmbedUrl}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
