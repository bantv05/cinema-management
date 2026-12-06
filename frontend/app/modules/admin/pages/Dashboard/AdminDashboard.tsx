"use client";

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import { Armchair, Clapperboard, Film, Ticket, Users, Wallet } from "lucide-react";
import { useEffect, useState } from "react";
import { getErrorMessage } from "@/lib/apiClient";
import {
  DASHBOARD_RANGE_LABEL,
  dashboardApiService,
  type DailyPoint,
  type DashboardRange,
  type DashboardSummary,
  type RecentActivity,
  type TopMovie,
} from "@/services/dashboardApi";
import { movieApiService } from "@/services/movieApi";
import { BarChart, HorizontalBars, Panel, StatCard, formatCompact, formatNumber, formatVnd } from "./components/DashboardWidgets";
import RecentActivityList from "./components/RecentActivityList";

interface DashboardData {
  summary: DashboardSummary;
  daily: DailyPoint[];
  topMovies: TopMovie[];
  activities: RecentActivity[];
}

interface MovieCounts {
  nowShowing: number;
  comingSoon: number;
}

type Loadable<T> = { key: string; data: T | null; error: string | null };

const RANGES: DashboardRange[] = ["7d", "month", "year"];

const axisLabel = (date: string) => {
  const [, month, day] = date.split("-");
  return day ? `${day}/${month}` : `T${Number(month)}`;
};

export default function AdminDashboard() {
  const [range, setRange] = useState<DashboardRange>("7d");
  const [reloadCount, setReloadCount] = useState(0);

  const statsKey = `${range}|${reloadCount}`;
  const [stats, setStats] = useState<Loadable<DashboardData>>({ key: "", data: null, error: null });
  const statsLoading = stats.key !== statsKey;

  const moviesKey = String(reloadCount);
  const [movies, setMovies] = useState<Loadable<MovieCounts>>({ key: "", data: null, error: null });
  const moviesLoading = movies.key !== moviesKey;

  useEffect(() => {
    let ignore = false;
    Promise.all([
      dashboardApiService.getSummary(range),
      dashboardApiService.getDaily(range),
      dashboardApiService.getTopMovies(range, 5),
      dashboardApiService.getRecentActivities(8),
    ])
      .then(([summary, daily, topMovies, activities]) => {
        if (!ignore) setStats({ key: statsKey, data: { summary, daily, topMovies, activities }, error: null });
      })
      .catch((error: unknown) => {
        if (!ignore) setStats({ key: statsKey, data: null, error: getErrorMessage(error, "Không thể tải số liệu thống kê") });
      });
    return () => { ignore = true; };
  }, [range, statsKey]);

  useEffect(() => {
    let ignore = false;
    Promise.all([
      movieApiService.getMovies({ status: "NOW_SHOWING", size: 1 }),
      movieApiService.getMovies({ status: "COMING_SOON", size: 1 }),
    ])
      .then(([now, soon]) => {
        if (!ignore) setMovies({ key: moviesKey, data: { nowShowing: now.totalElements, comingSoon: soon.totalElements }, error: null });
      })
      .catch((error: unknown) => {
        if (!ignore) setMovies({ key: moviesKey, data: null, error: getErrorMessage(error, "Không thể tải số lượng phim") });
      });
    return () => { ignore = true; };
  }, [moviesKey]);

  const data = statsLoading ? null : stats.data;
  const summary = data?.summary;
  const unit = range === "year" ? "tháng" : "ngày";
  const retry = () => setReloadCount((n) => n + 1);

  return (
    <div className="space-y-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Tổng quan</h2>
          <p className="text-sm text-slate-500">Số liệu kinh doanh theo {DASHBOARD_RANGE_LABEL[range].toLowerCase()}</p>
        </div>
        <ToggleButtonGroup
          size="small"
          exclusive
          color="primary"
          value={range}
          onChange={(_, value: DashboardRange | null) => value && setRange(value)}
          aria-label="Khoảng thời gian"
        >
          {RANGES.map((r) => (
            <ToggleButton key={r} value={r} sx={{ textTransform: "none", px: 2 }}>
              {DASHBOARD_RANGE_LABEL[r]}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </div>

      {!statsLoading && stats.error && (
        <Alert severity="error" action={<Button color="inherit" size="small" onClick={retry}>Thử lại</Button>}>
          {stats.error}
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Tổng doanh thu" value={summary ? formatVnd(summary.totalRevenue) : statsLoading ? null : "—"}
          icon={<Wallet className="h-5 w-5" />} accent="bg-indigo-50 text-indigo-600" />
        <StatCard label="Vé đã bán" value={summary ? formatNumber(summary.ticketsSold) : statsLoading ? null : "—"}
          icon={<Ticket className="h-5 w-5" />} accent="bg-violet-50 text-violet-600" />
        <StatCard label="Tổng người dùng" hint="Toàn bộ tài khoản khách hàng" value={summary ? formatNumber(summary.totalUsers) : statsLoading ? null : "—"}
          icon={<Users className="h-5 w-5" />} accent="bg-sky-50 text-sky-600" />
        <StatCard label="Tỷ lệ lấp đầy" value={summary ? `${summary.occupancyRate.toFixed(1)}%` : statsLoading ? null : "—"}
          icon={<Armchair className="h-5 w-5" />} accent="bg-emerald-50 text-emerald-600" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard label="Phim đang chiếu"
          value={movies.data ? formatNumber(movies.data.nowShowing) : moviesLoading ? null : "—"}
          icon={<Film className="h-5 w-5" />} accent="bg-indigo-50 text-indigo-600" />
        <StatCard label="Phim sắp chiếu"
          value={movies.data ? formatNumber(movies.data.comingSoon) : moviesLoading ? null : "—"}
          icon={<Clapperboard className="h-5 w-5" />} accent="bg-violet-50 text-violet-600" />
      </div>
      {!moviesLoading && movies.error && (
        <Alert severity="error" action={<Button color="inherit" size="small" onClick={retry}>Thử lại</Button>}>
          {movies.error}
        </Alert>
      )}

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title={`Doanh thu theo ${unit}`}>
          <BarChart loading={statsLoading} colorClass="bg-indigo-500"
            data={(data?.daily ?? []).map((p) => ({ label: axisLabel(p.date), value: p.revenue, tooltip: `${axisLabel(p.date)}: ${formatVnd(p.revenue)}` }))} />
        </Panel>
        <Panel title={`Vé bán theo ${unit}`}>
          <BarChart loading={statsLoading} colorClass="bg-violet-500"
            data={(data?.daily ?? []).map((p) => ({ label: axisLabel(p.date), value: p.tickets, tooltip: `${axisLabel(p.date)}: ${formatNumber(p.tickets)} vé` }))} />
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title="Top phim bán chạy">
          <HorizontalBars loading={statsLoading}
            items={(data?.topMovies ?? []).map((m) => ({ key: m.movieId, label: m.title, value: m.ticketsSold, sub: `${formatNumber(m.ticketsSold)} vé · ${formatCompact(m.revenue)}đ` }))} />
        </Panel>
        <Panel title="Hoạt động gần đây">
          <RecentActivityList loading={statsLoading} items={data?.activities ?? []} />
        </Panel>
      </div>
    </div>
  );
}
