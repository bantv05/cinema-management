import Skeleton from "@mui/material/Skeleton";
import Tooltip from "@mui/material/Tooltip";
import type { ReactNode } from "react";

export const formatVnd = (value: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 }).format(value);

export const formatCompact = (value: number) =>
  new Intl.NumberFormat("vi-VN", { notation: "compact", maximumFractionDigits: 1 }).format(value);

export const formatNumber = (value: number) => new Intl.NumberFormat("vi-VN").format(value);

export function Panel({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

interface StatCardProps {
  label: string;
  value: string | null;
  hint?: string;
  icon: ReactNode;
  accent: string;
}

export function StatCard({ label, value, hint, icon, accent }: StatCardProps) {
  return (
    <div className="flex items-start gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${accent}`}>{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-slate-500">{label}</p>
        {value === null ? (
          <Skeleton variant="text" width="70%" height={36} />
        ) : (
          <p className="truncate text-2xl font-semibold text-slate-900">{value}</p>
        )}
        {hint && <p className="mt-0.5 text-xs text-slate-400">{hint}</p>}
      </div>
    </div>
  );
}

interface BarDatum {
  label: string;
  value: number;
  tooltip: string;
}

export function BarChart({ data, colorClass, loading }: { data: BarDatum[]; colorClass: string; loading: boolean }) {
  if (loading) return <Skeleton variant="rounded" height={220} />;
  if (data.length === 0) return <EmptyState text="Chưa có dữ liệu trong khoảng thời gian này" />;

  const max = Math.max(...data.map((d) => d.value), 1);
  const labelEvery = Math.ceil(data.length / 10);

  return (
    <div className="flex h-[220px] flex-col">
      <div className="flex min-h-0 flex-1 items-end gap-1 border-b border-slate-200 sm:gap-1.5">
        {data.map((d) => (
          <Tooltip key={d.label} title={d.tooltip} arrow placement="top">
            <div className="flex h-full flex-1 items-end">
              <div
                className={`w-full rounded-t-md transition-opacity hover:opacity-80 ${colorClass}`}
                style={{ height: `${Math.max((d.value / max) * 100, 2)}%` }}
              />
            </div>
          </Tooltip>
        ))}
      </div>
      <div className="mt-1.5 flex gap-1 sm:gap-1.5">
        {data.map((d, i) => (
          <span key={d.label} className="flex-1 truncate text-center text-[10px] text-slate-400">
            {i % labelEvery === 0 ? d.label : ""}
          </span>
        ))}
      </div>
    </div>
  );
}

export function HorizontalBars({ items, loading }: { items: { key: number; label: string; value: number; sub: string }[]; loading: boolean }) {
  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 5 }, (_, i) => <Skeleton key={i} variant="rounded" height={34} />)}
      </div>
    );
  }
  if (items.length === 0) return <EmptyState text="Chưa có phim nào bán vé" />;

  const max = Math.max(...items.map((i) => i.value), 1);
  return (
    <ol className="space-y-3">
      {items.map((item, index) => (
        <li key={item.key}>
          <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
            <span className="truncate font-medium text-slate-700">
              <span className="mr-1.5 text-slate-400">{index + 1}.</span>
              {item.label}
            </span>
            <span className="shrink-0 text-xs text-slate-500">{item.sub}</span>
          </div>
          <div className="h-2 rounded-full bg-slate-100">
            <div className="h-2 rounded-full bg-gradient-to-r from-indigo-500 to-violet-500" style={{ width: `${(item.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ol>
  );
}

export function EmptyState({ text }: { text: string }) {
  return <p className="py-10 text-center text-sm text-slate-400">{text}</p>;
}
