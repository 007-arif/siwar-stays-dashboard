import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { toast } from "sonner";

import { DatePicker } from "@/components/shared/DatePicker";
import { GuestNameButton, ReservationPreview } from "@/components/shared/ReservationPreview";
import { TurnaroundBadge } from "@/components/shared/TurnaroundBadge";
import { ChannelBadge, EmptyState, PageHeader, Panel, Pill } from "@/components/shared/ui";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useApp } from "@/context/AppContext";
import { useLive } from "@/hooks/useLive";
import { todayISO } from "@/lib/dates";
import { pageHead } from "@/lib/head";
import { dateSearch } from "@/lib/search";
import { reservationService } from "@/services";
import type { ISODate, ReservationView } from "@/types";

export const Route = createFileRoute("/front-desk/departures")({
  validateSearch: dateSearch,
  head: () => pageHead("Departures", "Departing guests for any date, with check-out time and turnaround status."),
  component: Departures,
});

function Departures() {
  const { t, user, fmtDate } = useApp();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const date = search.date ?? todayISO();
  const setDate = (d: ISODate) => navigate({ to: ".", search: { date: d }, replace: true });
  const [preview, setPreview] = useState<string | null>(null);
  const rows = useLive(() => reservationService.departures(user, date), [user, date]);

  const checkOut = (r: ReservationView) => {
    const result = reservationService.checkOut(user, r.id);
    if (result.ok) toast.success(t("{guest} checked out of {unit}", { guest: r.guest.fullName, unit: r.unit.name }));
    else toast.error(t("Check-out could not be completed."));
  };

  return (
    <>
      <PageHeader
        eyebrow={t("Front Desk")}
        title={t("Departures")}
        description={t("Guests leaving on the selected day and how far each unit is through its turnaround.")}
        actions={<DatePicker value={date} onChange={setDate} label={t("Departure date")} />}
      />
      <Panel title={fmtDate(date, "EEEE, d MMMM yyyy")} action={<Pill>{t("{n} departures", { n: rows.length })}</Pill>}>
        {rows.length === 0 ? (
          <EmptyState icon={LogOut} title={t("No departures on this day.")} hint={t("Pick another date to see its departing guests.")} />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("Guest Name")}</TableHead>
                <TableHead>{t("Unit")}</TableHead>
                <TableHead>{t("Channel")}</TableHead>
                <TableHead>{t("Check-out Time")}</TableHead>
                <TableHead>{t("Room / Turnaround Status")}</TableHead>
                <TableHead className="text-end">{t("Action")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>
                    <GuestNameButton reservation={r} onOpen={setPreview} />
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{r.unit.name}</TableCell>
                  <TableCell>
                    <ChannelBadge channel={r.channel} />
                  </TableCell>
                  <TableCell dir="ltr" className="rtl:text-end">
                    {r.checkOutTime}
                  </TableCell>
                  <TableCell>
                    <TurnaroundBadge status={r.turnaroundStatus} upcoming={r.status === "upcoming"} />
                  </TableCell>
                  <TableCell className="text-end">
                    {r.status === "checked_in" ? (
                      <Button size="sm" variant="outline" className="gap-2 bg-card" onClick={() => checkOut(r)}>
                        <LogOut className="size-4 rtl:rotate-180" />
                        {t("Check-out")}
                      </Button>
                    ) : r.status === "checked_out" ? (
                      <Pill>{t("Checked out")}</Pill>
                    ) : null}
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
