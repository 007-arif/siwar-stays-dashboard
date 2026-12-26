import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, CheckCircle2, Lock, ShieldCheck } from "lucide-react";

import { DatePicker } from "@/components/shared/DatePicker";
import { PageHeader, Panel, Pill } from "@/components/shared/ui";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useApp } from "@/context/AppContext";
import { useLive } from "@/hooks/useLive";
import { channelGroups, channelMeta, groupOf, type ChannelGroup } from "@/lib/channels";
import { addDaysISO, diffDays, isValidISO, todayISO } from "@/lib/dates";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";
import { reservationService, unitService } from "@/services";
import type { ISODate, ReservationView } from "@/types";

const DAYS = 14;
type View = "all" | ChannelGroup;
const isView = (v: unknown): v is ChannelGroup => channelGroups.some((g) => g.id === v);

export const Route = createFileRoute("/calendar")({
  validateSearch: (search: Record<string, unknown>): { start?: string; view?: ChannelGroup } => {
    const start = search["start"];
    const view = search["view"];
    return { ...(isValidISO(start) ? { start } : {}), ...(isView(view) ? { view } : {}) };
  },
  head: () => pageHead("Channels & Calendar", "Unified multi-channel calendar with automatic cross-channel blocking."),
  component: CalendarPage,
});

function CalendarPage() {
  const { t, user, fmtDate } = useApp();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const today = todayISO();
  const start = search.start ?? addDaysISO(today, -2);
  const view: View = search.view ?? "all";
  const days = Array.from({ length: DAYS }, (_, i) => addDaysISO(start, i));

  const setStart = (d: ISODate) =>
    navigate({ to: ".", search: { start: d, ...(search.view ? { view: search.view } : {}) }, replace: true });
  const setView = (v: View) =>
    navigate({ to: ".", search: { ...(search.start ? { start: search.start } : {}), ...(v === "all" ? {} : { view: v }) }, replace: true });

  const units = useLive(() => unitService.list(user), [user]);
  const reservations = useLive(() => reservationService.inRange(user, start, DAYS), [user, start]);
  const cols = { gridTemplateColumns: `190px repeat(${DAYS}, minmax(64px, 1fr))` };

  return (
    <>
      <PageHeader
        eyebrow={t("Live Calendar")}
        title={t("Channels & Calendar")}
        description={t("One calendar for every channel. A booking on one site blocks the same dates on all the others, so a unit can never be double-booked.")}
        actions={<DatePicker value={start} onChange={setStart} label={t("Calendar start date")} step={7} />}
      />

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label={t("Channel view")}>
          <ViewTab active={view === "all"} onClick={() => setView("all")} label={t("All channels")} />
          {channelGroups.map((g) => (
            <ViewTab key={g.id} active={view === g.id} onClick={() => setView(g.id)} label={g.label} cssVar={g.cssVar} />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Pill tone="success" icon={CheckCircle2}>
            {t("Synced with all sites")}
          </Pill>
          <Pill icon={ShieldCheck}>{t("Auto-blocking on")}</Pill>
        </div>
      </div>

      <Panel>
        <div className="overflow-x-auto">
          <div className="min-w-[1100px]">
            <div className="grid border-b bg-muted/60 text-xs" style={cols}>
              <div className="sticky start-0 z-20 bg-muted px-4 py-3 font-medium uppercase tracking-wider text-muted-foreground">{t("Unit")}</div>
              {days.map((d) => (
                <div key={d} className={cn("border-s px-1 py-2 text-center", d === today && "bg-gold-soft")}>
                  <p className="text-muted-foreground">{fmtDate(d, "EEE")}</p>
                  <p className={cn("font-medium", d === today && "text-primary")}>{fmtDate(d, "d MMM")}</p>
                </div>
              ))}
            </div>
            {units.map((u) => (
              <div key={u.id} className="grid border-b last:border-b-0" style={cols}>
                <div className="sticky start-0 z-20 row-start-1 flex min-h-16 flex-col justify-center border-e bg-card px-4 py-2" style={{ gridColumn: 1 }}>
                  <p className="truncate text-sm font-medium">{u.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {t("Floor {n}", { n: u.floor })} · {u.area}
                  </p>
                </div>
                {days.map((d, i) => (
                  <div key={d} className={cn("row-start-1 border-s", d === today && "bg-gold-soft/60")} style={{ gridColumn: i + 2 }} />
                ))}
                {reservations
                  .filter((r) => r.unitId === u.id)
                  .map((r) => (
                    <Block key={r.id} r={r} start={start} view={view} />
                  ))}
              </div>
            ))}
          </div>
        </div>
      </Panel>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
        {channelGroups.map((g) => (
          <span key={g.id} className="inline-flex items-center gap-2">
            <span className="size-2.5 rounded-full" style={{ backgroundColor: `var(${g.cssVar})` }} />
            {g.label}
          </span>
        ))}
        <span className="inline-flex items-center gap-2">
          <span className="hatch size-4 rounded border" />
          {t("Blocked by another channel")}
        </span>
        <span className="inline-flex items-center gap-2">
          <Lock className="size-3.5" />
          {t("Dates locked on every other site")}
        </span>
        <span className="ms-auto text-xs">{t("Phase 1 · sync is simulated until channels are connected")}</span>
      </div>
    </>
  );
}

function ViewTab({ active, onClick, label, cssVar }: { active: boolean; onClick: () => void; label: string; cssVar?: string }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm transition-colors",
        active ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-accent",
      )}
    >
      {cssVar && <span className="size-2 rounded-full" style={{ backgroundColor: `var(${cssVar})` }} />}
      {label}
    </button>
  );
}

function Block({ r, start, view }: { r: ReservationView; start: ISODate; view: View }) {
  const { t, fmtDate } = useApp();
  const from = Math.max(0, diffDays(r.checkInDate, start));
  const to = Math.min(DAYS, diffDays(r.checkOutDate, start));
  if (to <= from) return null;
  const meta = channelMeta[r.channel];
  const group = groupOf(r.channel);
  const blocked = view !== "all" && group !== view;
  const color = `var(${meta.cssVar})`;
  const others = channelGroups.filter((g) => g.id !== group);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "z-10 row-start-1 m-1 flex min-w-0 flex-col justify-center overflow-hidden rounded-md border border-s-4 px-2 py-1 text-start text-xs transition-shadow hover:shadow-md",
            blocked && "hatch text-muted-foreground",
          )}
          style={{
            gridColumn: `${from + 2} / span ${to - from}`,
            borderInlineStartColor: blocked ? "var(--input)" : color,
            ...(blocked ? {} : { backgroundColor: `color-mix(in oklab, ${color} 14%, var(--card))` }),
          }}
        >
          <span className="flex items-center gap-1 truncate font-medium text-foreground">
            <Lock className="size-3 shrink-0 opacity-60" />
            <span className="truncate">{blocked ? t("Blocked") : r.guest.fullName}</span>
          </span>
          <span className="truncate text-muted-foreground">
            {blocked ? t("via {channel}", { channel: meta.label }) : `${meta.label} · ${fmtDate(r.checkInDate, "d MMM")} – ${fmtDate(r.checkOutDate, "d MMM")}`}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-80" align="start">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-gold">{r.id}</p>
        <p className="mt-1 font-display text-xl text-primary">{r.guest.fullName}</p>
        <p className="text-sm text-muted-foreground">{r.unit.name}</p>
        <div className="mt-3 space-y-1.5 text-sm">
          <p>
            {fmtDate(r.checkInDate, "EEE, d MMM")} → {fmtDate(r.checkOutDate, "EEE, d MMM")} · {t("{n} nights", { n: r.nights })}
          </p>
          <p className="flex items-center gap-2">
            <span className="size-2 rounded-full" style={{ backgroundColor: color }} />
            {t("Booked via {channel}", { channel: meta.label })}
          </p>
        </div>
        <div className="mt-3 rounded-lg border bg-muted/60 p-3">
          <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">{t("Automatically blocked on")}</p>
          <div className="flex flex-wrap gap-1.5">
            {others.map((g) => (
              <Pill key={g.id} icon={Lock}>
                {g.label}
              </Pill>
            ))}
          </div>
        </div>
        <Link
          to="/reservations/$id"
          params={{ id: r.id }}
          className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          {t("Open Reservation")}
          <ArrowUpRight className="size-4 rtl:-scale-x-100" />
        </Link>
      </PopoverContent>
    </Popover>
  );
}
