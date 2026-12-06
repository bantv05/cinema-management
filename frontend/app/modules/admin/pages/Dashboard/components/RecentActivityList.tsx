import Skeleton from "@mui/material/Skeleton";
import { CalendarPlus, CircleCheck, CircleX, UserPlus, type LucideIcon } from "lucide-react";
import type { ActivityType, RecentActivity } from "@/services/dashboardApi";
import { EmptyState } from "./DashboardWidgets";

const ACTIVITY_STYLE: Record<ActivityType, { icon: LucideIcon; className: string }> = {
  BOOKING_PAID: { icon: CircleCheck, className: "bg-emerald-50 text-emerald-600" },
  BOOKING_CANCELLED: { icon: CircleX, className: "bg-rose-50 text-rose-600" },
  USER_REGISTERED: { icon: UserPlus, className: "bg-sky-50 text-sky-600" },
  SHOWTIME_CREATED: { icon: CalendarPlus, className: "bg-violet-50 text-violet-600" },
};

const relativeFormatter = new Intl.RelativeTimeFormat("vi", { numeric: "auto" });

function formatRelative(iso: string): string {
  const minutes = Math.round((new Date(iso).getTime() - Date.now()) / 60_000);
  if (Math.abs(minutes) < 60) return relativeFormatter.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return relativeFormatter.format(hours, "hour");
  return relativeFormatter.format(Math.round(hours / 24), "day");
}

export default function RecentActivityList({ items, loading }: { items: RecentActivity[]; loading: boolean }) {
  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 5 }, (_, i) => <Skeleton key={i} variant="rounded" height={40} />)}
      </div>
    );
  }
  if (items.length === 0) return <EmptyState text="Chưa có hoạt động nào" />;

  return (
    <ul className="divide-y divide-slate-100">
      {items.map((item) => {
        const { icon: Icon, className } = ACTIVITY_STYLE[item.type];
        return (
          <li key={item.key}className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0">
            <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${className}`}>
              <Icon className="h-4 w-4" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-slate-700">{item.description}</p>
              <p className="text-xs text-slate-400">{formatRelative(item.createdAt)}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
