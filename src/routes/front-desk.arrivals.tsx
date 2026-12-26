import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { LogIn } from "lucide-react";

import { CheckInButton } from "@/components/shared/CheckInButton";
import { DatePicker } from "@/components/shared/DatePicker";
import { GuestNameButton, ReservationPreview } from "@/components/shared/ReservationPreview";
import { ChannelBadge, ClearanceBadge, EmptyState, PageHeader, Panel, Pill } from "@/components/shared/ui";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useApp } from "@/context/AppContext";
import { useLive } from "@/hooks/useLive";
import { todayISO } from "@/lib/dates";
import { pageHead } from "@/lib/head";
import { dateSearch } from "@/lib/search";
import { reservationService } from "@/services";
import type { ISODate } from "@/types";

export const Route = createFileRoute("/front-desk/arrivals")({
  validateSearch: dateSearch,
  head: () => pageHead("Arrivals", "Arriving guests for any date, with clearance status and check-in."),
  component: Arrivals,
});

function Arrivals() {
  const { t, user, fmtDate } = useApp();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const date = search.date ?? todayISO();
  const setDate = (d: ISODate) => navigate({ to: ".", search: { date: d }, replace: true });
  const [preview, setPreview] = useState<string | null>(null);
  const rows = useLive(() => reservationService.arrivals(user, date), [user, date]);
  const notCleared = rows.filter((r) => r.guest.clearanceStatus === "not_cleared").length;

  return (
    <>
      <PageHeader
        eyebrow={t("Front Desk")}
        title={t("Arrivals")}
        description={t("Clearance is controlled from each guest's profile. Not Cleared guests need a confirmed override to check in.")}
        actions={<DatePicker value={date} onChange={setDate} label={t("Arrival date")} />}
      />
      <Panel
        title={fmtDate(date, "EEEE, d MMMM yyyy")}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Pill>{t("{n} arrivals", { n: rows.length })}</Pill>
            {notCleared > 0 && <Pill tone="warning">{t("{n} not cleared", { n: notCleared })}</Pill>}
          </div>
        }
      >
        {rows.length === 0 ? (
          <EmptyState icon={LogIn} title={t("No arrivals on this day.")} hint={t("Pick another date to see its arriving guests.")} />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("Guest Name")}</TableHead>
                <TableHead>{t("Check-out Date")}</TableHead>
                <TableHead>{t("Unit Name")}</TableHead>
                <TableHead>{t("Booking Channel")}</TableHead>
                <TableHead>{t("Nights")}</TableHead>
                <TableHead>{t("Clearance Status")}</TableHead>
                <TableHead className="text-end">{t("Action")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id} data-testid={`arrival-${r.id}`}>
                  <TableCell>
                    <GuestNameButton reservation={r} onOpen={setPreview} />
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{fmtDate(r.checkOutDate, "EEE, d MMM")}</TableCell>
                  <TableCell className="whitespace-nowrap">{r.unit.name}</TableCell>
                  <TableCell>
                    <ChannelBadge channel={r.channel} />
                  </TableCell>
                  <TableCell>{r.nights}</TableCell>
                  <TableCell>
                    <ClearanceBadge status={r.guest.clearanceStatus} />
                  </TableCell>
                  <TableCell className="text-end">
                    <CheckInButton reservation={r} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>
      <ReservationPreview reservationId={preview} onClose={() => setPreview(null)} />
    </>
  );
}
