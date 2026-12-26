import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BedDouble, FileWarning, LogIn, LogOut } from "lucide-react";

import { DatePicker } from "@/components/shared/DatePicker";
import { GuestNameButton, ReservationPreview } from "@/components/shared/ReservationPreview";
import { ChannelBadge, ClearanceBadge, EmptyState, KpiCard, PageHeader, Panel, Pill } from "@/components/shared/ui";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useApp } from "@/context/AppContext";
import { useLive } from "@/hooks/useLive";
import { todayISO } from "@/lib/dates";
import { pageHead } from "@/lib/head";
import { dateSearch } from "@/lib/search";
import { reservationService } from "@/services";
import type { ISODate, ReservationView } from "@/types";

export const Route = createFileRoute("/")({
  validateSearch: dateSearch,
  head: () => pageHead("Dashboard", "Daily overview of check-ins, check-outs, in-house guests and units pending clearance."),
  component: Overview,
});

function Overview() {
  const { t, user, fmtDate } = useApp();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const today = todayISO();
  const date = search.date ?? today;
  const setDate = (d: ISODate) => navigate({ to: ".", search: { date: d }, replace: true });
  const [preview, setPreview] = useState<string | null>(null);

  const data = useLive(
    () => ({
      arrivals: reservationService.arrivals(user, date),
      departures: reservationService.departures(user, date),
      inHouse: reservationService.inHouseOn(user, date),
      pending: reservationService.pendingClearance(user, date),
    }),
    [user, date],
  );

  const dayLabel = date === today ? t("Today") : date < today ? t("Past day") : t("Upcoming day");

  return (
    <>
      <PageHeader
        eyebrow={`${dayLabel} · ${fmtDate(date, "EEEE")}`}
        title={t("Dashboard")}
        description={t("Pick any day — past, today or future — to inspect its arrivals, departures and occupancy.")}
        actions={<DatePicker value={date} onChange={setDate} label={t("Overview date")} />}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label={t("Total Check-ins")} value={data.arrivals.length} icon={LogIn} hint={fmtDate(date, "d MMM yyyy")} />
        <KpiCard label={t("Total Check-outs")} value={data.departures.length} icon={LogOut} hint={fmtDate(date, "d MMM yyyy")} />
        <KpiCard label={t("In-House")} value={data.inHouse.length} icon={BedDouble} tone="gold" hint={t("Occupied units")} />
        <KpiCard
          label={t("Units Pending Clearance")}
          value={data.pending.length}
          icon={FileWarning}
          tone={data.pending.length > 0 ? "warning" : "primary"}
          hint={t("Arrivals with unverified documents")}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <DayList
          title={t("Check-ins")}
          rows={data.arrivals}
          empty={t("No check-ins on this day.")}
          icon={LogIn}
          onOpen={setPreview}
          link={
            <Link to="/front-desk/arrivals" search={{ date }} className="text-sm font-medium text-primary underline-offset-4 hover:underline">
              {t("Open Arrivals")}
            </Link>
          }
        />
        <DayList
          title={t("Check-outs")}
          rows={data.departures}
          empty={t("No check-outs on this day.")}
          icon={LogOut}
          onOpen={setPreview}
          link={
            <Link to="/front-desk/departures" search={{ date }} className="text-sm font-medium text-primary underline-offset-4 hover:underline">
              {t("Open Departures")}
            </Link>
          }
        />
      </div>
      <ReservationPreview reservationId={preview} onClose={() => setPreview(null)} />
    </>
  );
}

function DayList({ title, rows, empty, icon, onOpen, link }: { title: string; rows: ReservationView[]; empty: string; icon: typeof LogIn; onOpen: (id: string) => void; link: React.ReactNode }) {
  const { t } = useApp();
  return (
    <Panel
      title={title}
      action={
        <div className="flex items-center gap-3">
          <Pill>{rows.length}</Pill>
          {link}
        </div>
      }
    >
      {rows.length === 0 ? (
        <EmptyState icon={icon} title={empty} />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("Guest Name")}</TableHead>
              <TableHead>{t("Unit")}</TableHead>
              <TableHead>{t("Channel")}</TableHead>
              <TableHead>{t("Clearance Status")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.id}>
                <TableCell>
                  <GuestNameButton reservation={r} onOpen={onOpen} />
                </TableCell>
                <TableCell className="whitespace-nowrap">{r.unit.name}</TableCell>
                <TableCell>
                  <ChannelBadge channel={r.channel} />
                </TableCell>
                <TableCell>
                  <ClearanceBadge status={r.guest.clearanceStatus} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Panel>
  );
}
