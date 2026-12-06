"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { cinemaApiService, type Cinema } from "@/services/cinemaApi";
import { getErrorMessage } from "@/lib/apiClient";

export function useCinemas() {
  const [cinemas, setCinemas] = useState<Cinema[]>([]);
  const [selectedCinemaId, setSelectedCinemaId] = useState<number | null>(null);
  const [selectedCity, setSelectedCity] = useState<string>("ALL");
  const [searchKeyword, setSearchKeyword] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTrigger, setReloadTrigger] = useState<number>(0);

  useEffect(() => {
    let ignore = false;

    cinemaApiService
      .getAll("ACTIVE")
      .then((data: Cinema[]) => {
        const rawList = Array.isArray(data) && data.length > 0 ? data : [];
        if (rawList.length === 0) {
          return cinemaApiService.getAll();
        }
        return rawList;
      })
      .then((data: Cinema[]) => {
        if (ignore) return;
        const validList = Array.isArray(data) ? data : [];
        setCinemas(validList);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (ignore) return;
        setError(getErrorMessage(err, "Không thể tải danh sách cụm rạp từ máy chủ."));
        setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [reloadTrigger]);

  const cities = useMemo(() => {
    const citySet = new Set<string>();
    cinemas.forEach((c) => {
      if (c.city && c.city.trim()) {
        citySet.add(c.city.trim());
      }
    });
    return Array.from(citySet).sort();
  }, [cinemas]);

  const filteredCinemas = useMemo(() => {
    return cinemas.filter((cinema) => {
      const matchCity =
        selectedCity === "ALL" ||
        (cinema.city && cinema.city.trim() === selectedCity.trim());

      const term = searchKeyword.toLowerCase().trim();
      const matchKeyword =
        !term ||
        cinema.name.toLowerCase().includes(term) ||
        cinema.address.toLowerCase().includes(term) ||
        (cinema.city && cinema.city.toLowerCase().includes(term));

      return matchCity && matchKeyword;
    });
  }, [cinemas, selectedCity, searchKeyword]);

  const selectedCinema = useMemo(() => {
    if (filteredCinemas.length === 0) return null;
    if (selectedCinemaId != null) {
      const found = filteredCinemas.find((c) => c.id === selectedCinemaId);
      if (found) return found;
    }
    return filteredCinemas[0];
  }, [filteredCinemas, selectedCinemaId]);

  const handleRetry = useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadTrigger((prev) => prev + 1);
  }, []);

  const handleSelectCinema = useCallback((cinema: Cinema) => {
    setSelectedCinemaId(cinema.id);
  }, []);

  const handleResetFilters = useCallback(() => {
    setSelectedCity("ALL");
    setSearchKeyword("");
  }, []);

  return {
    cinemas,
    filteredCinemas,
    selectedCinema,
    selectedCity,
    searchKeyword,
    cities,
    loading,
    error,
    setSelectedCity,
    setSearchKeyword,
    handleSelectCinema,
    handleRetry,
    handleResetFilters,
  };
}
