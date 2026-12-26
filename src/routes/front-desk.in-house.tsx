import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, BedDouble } from "lucide-react";

import { GuestNameButton, ReservationPreview } from "@/components/shared/ReservationPreview";
import { ClearanceBadge, EmptyState, PageHeader, Panel, Pill } from "@/components/shared/ui";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useApp } from "@/context/AppContext";
import { useLive } from "@/hooks/useLive";
import { diffDays, todayISO } from "@/lib/dates";
import { pageHead } from "@/lib/head";
import { reservationService } from "@/services";

export const Route = createFileRoute("/front-desk/in-house")({
  head: () => pageHead("In-House", "Guests currently staying inside units, with nights remaining and clearance status."),
  component: InHouse,
});

function InHouse() {
  const { t, user, fmtDate } = useApp();
  const [preview, setPreview] = useState<string | null>(null);
  const rows = useLive(() => reservationService.inHouse(user), [user]);
  const today = todayISO();

  return (
    <>
      <PageHeader eyebrow={t("Front Desk")} title={t("In-House")} description={t("Guests currently staying inside units.")} />
      <Panel title={t("Currently staying")} action={<Pill tone="gold">{t("{n} guests", { n: rows.length })}</Pill>}>
        {rows.length === 0 ? (
          <EmptyState icon={BedDouble} title={t("No guests in-house right now.")} />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("Guest Name")}</TableHead>
                <TableHead>{t("Unit")}</TableHead>
                <TableHead>{t("Check-in Date")}</TableHead>
                <TableHead>{t("Check-out Date")}</TableHead>
                <TableHead>{t("Nights Remaining")}</TableHead>
                <TableHead>{t("Clearance Status")}</TableHead>
                <TableHead className="text-end">{t("Reservation")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => {
                const left = Math.max(0, diffDays(r.checkOutDate, today));
                return (
                  <TableRow key={r.id}>
                    <TableCell>
                      <GuestNameButton reservation={r} onOpen={setPreview} />
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{r.unit.name}</TableCell>
                    <TableCell className="whitespace-nowrap">{fmtDate(r.checkInDate, "EEE, d MMM")}</TableCell>
                    <TableCell className="whitespace-nowrap">{fmtDate(r.checkOutDate, "EEE, d MMM")}</TableCell>
                    <TableCell>{left === 0 ? <Pill tone="warning">{t("Departs today")}</Pill> : left}</TableCell>
                    <TableCell>
                      <ClearanceBadge status={r.guest.clearanceStatus} />
                    </TableCell>
                    <TableCell className="text-end">
                      <Link
                        to="/reservations/$id"
                        params={{ id: r.id }}
                        className="inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
                      >
                        {r.id}
                        <ArrowUpRight className="size-4 rtl:-scale-x-100" />
                      </Link>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Panel>
      <ReservationPreview reservationId={preview} onClose={() => setPreview(null)} />
    </>
  );
}
