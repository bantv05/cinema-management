import {
  Armchair,
  Building2,
  CalendarClock,
  ChartColumn,
  CreditCard,
  Film,
  LayoutDashboard,
  Tags,
  Ticket,
  Users,
  Wand2,
  type LucideIcon,
} from "lucide-react";

export interface AdminMenuItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export interface AdminMenuGroup {
  label: string;
  items: AdminMenuItem[];
}

export const ADMIN_MENU: AdminMenuGroup[] = [
  {
    label: "Tổng quan",
    items: [{ label: "Dashboard", href: "/admin", icon: LayoutDashboard }],
  },
  {
    label: "Quản lý nội dung",
    items: [
      { label: "Phim", href: "/admin/movies", icon: Film },
      { label: "Suất chiếu", href: "/admin/showtimes", icon: CalendarClock },
    ],
  },
  {
    label: "Quản lý cơ sở",
    items: [
      { label: "Rạp chiếu", href: "/admin/cinemas", icon: Building2 },
      { label: "Phòng chiếu", href: "/admin/rooms", icon: Armchair },
    ],
  },
  {
    label: "Vận hành kinh doanh",
    items: [
      { label: "Doanh thu & báo cáo", href: "/admin/revenue", icon: ChartColumn },
      { label: "Xếp lịch tự động", href: "/admin/scheduling", icon: Wand2 },
    ],
  },
  {
    label: "Quản lý người dùng",
    items: [{ label: "Người dùng", href: "/admin/users", icon: Users }],
  },
  {
    label: "Cấu hình phim",
    items: [{ label: "Thể loại phim", href: "/admin/movie-config", icon: Tags }],
  },
  {
    label: "Đặt vé",
    items: [
      { label: "Đơn đặt vé", href: "/admin/bookings", icon: Ticket },
      { label: "Thanh toán", href: "/admin/payments", icon: CreditCard },
    ],
  },
];

export function isMenuItemActive(pathname: string, href: string): boolean {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function findActiveMenuItem(pathname: string): AdminMenuItem | undefined {
  return ADMIN_MENU.flatMap((group) => group.items).find((item) => isMenuItemActive(pathname, item.href));
}
