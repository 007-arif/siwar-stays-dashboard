import {
  BedDouble,
  Building2,
  CalendarRange,
  ConciergeBell,
  LayoutDashboard,
  LogIn,
  LogOut,
  MapPinned,
  MessagesSquare,
  Settings,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { FeatureFlag } from "@/lib/featureFlags";

export type NavPath =
  | "/"
  | "/calendar"
  | "/front-desk/arrivals"
  | "/front-desk/departures"
  | "/front-desk/in-house"
  | "/inbox"
  | "/maintenance"
  | "/guests"
  | "/properties"
  | "/operations"
  | "/settings";

export interface NavLeaf {
  label: string;
  to: NavPath;
  icon: LucideIcon;
  flag?: FeatureFlag;
}
export interface NavGroup {
  label: string;
  icon: LucideIcon;
  children: NavLeaf[];
}
export type NavItem = NavLeaf | NavGroup;

/** The sidebar, in order. Nothing else belongs here. */
export const navItems: NavItem[] = [
  { label: "Dashboard", to: "/", icon: LayoutDashboard },
  { label: "Channels & Calendar", to: "/calendar", icon: CalendarRange },
  {
    label: "Front Desk",
    icon: ConciergeBell,
    children: [
      { label: "Arrivals", to: "/front-desk/arrivals", icon: LogIn },
      { label: "Departures", to: "/front-desk/departures", icon: LogOut },
      { label: "In-House", to: "/front-desk/in-house", icon: BedDouble },
    ],
  },
  { label: "AI Inquiries & Inbox", to: "/inbox", icon: MessagesSquare, flag: "ENABLE_INBOX" },
  { label: "AI Maintenance & Tickets", to: "/maintenance", icon: Wrench },
  { label: "Guest CRM", to: "/guests", icon: Users },
  { label: "Properties & Units", to: "/properties", icon: Building2 },
  { label: "Operations", to: "/operations", icon: MapPinned, flag: "ENABLE_OPERATIONS_MODULE" },
  { label: "Settings", to: "/settings", icon: Settings },
];
