import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { ChevronDown, Languages, Lock, Menu, ShieldCheck, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useApp } from "@/context/AppContext";
import { isEnabled } from "@/lib/featureFlags";
import { cn } from "@/lib/utils";
import { userService } from "@/services";
import type { Role } from "@/types";
import { navItems, type NavLeaf } from "./nav";

export const roleLabel: Record<Role, string> = {
  super_admin: "Super Admin · HQ",
  area_manager: "Area Manager",
  housekeeper: "Housekeeping",
};

const isActive = (pathname: string, to: string) =>
  to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`);

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect width="40" height="40" rx="10" fill="var(--gold)" />
      <path
        d="M26.5 14.2c-1.2-2-3.4-3.2-6.3-3.2-3.7 0-6.3 2-6.3 5 0 6.3 10 3.6 10 7.6 0 1.5-1.4 2.5-3.6 2.5-2.3 0-4-1-4.9-2.9l-2.6 1.5c1.3 2.7 4 4.3 7.5 4.3 4 0 6.8-2.1 6.8-5.5 0-6.6-10-3.9-10-7.6 0-1.3 1.2-2.1 3.1-2.1 1.7 0 3 .7 3.8 2l2.5-1.6Z"
        fill="var(--primary)"
      />
    </svg>
  );
}

function NavLink({ item, nested, onNavigate }: { item: NavLeaf; nested?: boolean; onNavigate: () => void }) {
  const { t } = useApp();
  const { pathname } = useLocation();
  const active = isActive(pathname, item.to);
  const locked = item.flag ? !isEnabled(item.flag) : false;
  const Icon = item.icon;
  return (
    <Link
      to={item.to}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex items-center gap-3 rounded-lg border-s-2 border-transparent px-3 py-2.5 text-sm transition-colors",
        nested && "ms-4 py-2",
        active
          ? "border-sidebar-primary bg-sidebar-accent font-medium text-sidebar-accent-foreground"
          : "text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
      )}
    >
      <Icon className={cn("size-4 shrink-0", active && "text-sidebar-primary")} />
      <span className="min-w-0 flex-1 truncate">{t(item.label)}</span>
      {locked && <Lock className="size-3.5 shrink-0 text-sidebar-primary/80" aria-label={t("Locked")} />}
    </Link>
  );
}

function Sidebar({ onNavigate }: { onNavigate: () => void }) {
  const { t, user } = useApp();
  const { pathname } = useLocation();
  const inFrontDesk = pathname.startsWith("/front-desk");
  const [open, setOpen] = useState(true);
  useEffect(() => {
    if (inFrontDesk) setOpen(true);
  }, [inFrontDesk]);

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <Link to="/" onClick={onNavigate} className="flex items-center gap-3 px-5 pb-5 pt-6">
        <BrandMark className="size-10 shrink-0" />
        <span className="min-w-0">
          <span className="block font-display text-xl leading-tight text-sidebar-accent-foreground">Siwar Stays</span>
          <span className="block truncate text-[11px] uppercase tracking-[0.18em] text-sidebar-primary">
            {t("Serviced Residences")}
          </span>
        </span>
      </Link>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4" aria-label={t("Main navigation")}>
        {navItems.map((item) => {
          if (!("children" in item)) return <NavLink key={item.to} item={item} onNavigate={onNavigate} />;
          const Icon = item.icon;
          return (
            <div key={item.label}>
              <button
                type="button"
                onClick={() => setOpen((o) => !o)}
                aria-expanded={open}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg border-s-2 border-transparent px-3 py-2.5 text-sm transition-colors hover:bg-sidebar-accent/60",
                  inFrontDesk ? "font-medium text-sidebar-accent-foreground" : "text-sidebar-foreground/75",
                )}
              >
                <Icon className={cn("size-4 shrink-0", inFrontDesk && "text-sidebar-primary")} />
                <span className="flex-1 text-start">{t(item.label)}</span>
                <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
              </button>
              {open && (
                <div className="mt-1 space-y-1">
                  {item.children.map((child) => (
                    <NavLink key={child.to} item={child} nested onNavigate={onNavigate} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>
      <div className="border-t border-sidebar-border px-5 py-4">
        <p className="truncate text-sm font-medium text-sidebar-accent-foreground">{user.name}</p>
        <p className="truncate text-xs text-sidebar-foreground/70">
          {t(roleLabel[user.role])}
          {user.role === "area_manager" ? ` · ${user.assignedArea}` : ""}
        </p>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { t, lang, setLang, user, setUserId } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const close = () => setMobileOpen(false);

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 lg:block">
        <Sidebar onNavigate={close} />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button type="button" className="absolute inset-0 bg-foreground/40" aria-label={t("Close menu")} onClick={close} />
          <aside className="absolute inset-y-0 start-0 w-72 max-w-[85vw] shadow-xl">
            <Sidebar onNavigate={close} />
            <Button
              variant="ghost"
              size="icon"
              onClick={close}
              aria-label={t("Close menu")}
              className="absolute end-2 top-4 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            >
              <X />
            </Button>
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/90 px-4 backdrop-blur-sm sm:px-8">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label={t("Open menu")}>
            <Menu />
          </Button>
          <div className="hidden min-w-0 items-center gap-2 text-sm text-muted-foreground sm:flex">
            <ShieldCheck className="size-4 shrink-0 text-gold" />
            <span className="truncate">
              {user.role === "super_admin"
                ? t("Full access · all areas")
                : t("Scoped to {area} units only", { area: user.assignedArea })}
            </span>
          </div>
          <div className="ms-auto flex items-center gap-2">
            <Select value={user.id} onValueChange={setUserId}>
              <SelectTrigger className="h-9 w-[150px] bg-card sm:w-[220px]" aria-label={t("Signed in as")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {userService.webUsers().map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.name}
                    <span className="text-muted-foreground"> · {u.role === "super_admin" ? t("HQ") : u.assignedArea}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="sm"
              className="h-9 gap-2 bg-card"
              onClick={() => setLang(lang === "ar" ? "en" : "ar")}
              aria-label={t("Switch language")}
            >
              <Languages className="size-4" />
              {lang === "ar" ? "English" : "العربية"}
            </Button>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-8 sm:py-8">{children}</main>
      </div>
    </div>
  );
}
