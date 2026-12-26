import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useApp } from "@/context/AppContext";
import { useLive } from "@/hooks/useLive";
import { reservationService } from "@/services";
import type { ReservationView } from "@/types";
import { ChannelBadge, ClearanceBadge, Field } from "./ui";

/** Quick Reservation Preview: the lightweight modal behind every guest name. */
export function ReservationPreview({ reservationId, onClose }: { reservationId: string | null; onClose: () => void }) {
  const { t, user, money, fmtDate } = useApp();
  const r = useLive(() => (reservationId ? reservationService.get(user, reservationId) : undefined), [user, reservationId]);

  return (
    <Dialog open={reservationId !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        {r && (
          <>
            <DialogHeader>
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-gold">
                {t("Reservation")} {r.id}
              </p>
              <DialogTitle className="font-display text-2xl text-primary">{r.guest.fullName}</DialogTitle>
              <DialogDescription>{r.unit.name}</DialogDescription>
            </DialogHeader>
            <div className="rounded-xl bg-primary px-5 py-4 text-primary-foreground">
              <p className="text-xs uppercase tracking-wider text-primary-foreground/70">{t("Amount Paid")}</p>
              <p className="mt-1 font-display text-3xl">{money(r.amountPaidEGP)}</p>
              <p className="mt-1 text-xs text-primary-foreground/70">
                {t("of {total} total", { total: money(r.totalAmountEGP) })}
              </p>
            </div>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
              <Field label={t("Check-in")}>
                {fmtDate(r.checkInDate)} · <span dir="ltr">{r.checkInTime}</span>
              </Field>
              <Field label={t("Check-out")}>
                {fmtDate(r.checkOutDate)} · <span dir="ltr">{r.checkOutTime}</span>
              </Field>
              <Field label={t("Booking Date")}>{fmtDate(r.bookingDate)}</Field>
              <Field label={t("Channel")}>
                <ChannelBadge channel={r.channel} />
              </Field>
              <Field label={t("Nights")}>{r.nights}</Field>
              <Field label={t("Clearance Status")}>
                <ClearanceBadge status={r.guest.clearanceStatus} />
              </Field>
              <Field label={t("Notes")} className="col-span-2">
                <span className="font-normal text-muted-foreground">{r.notes || t("No notes.")}</span>
              </Field>
            </dl>
            <DialogFooter>
              <Button variant="outline" onClick={onClose}>
                {t("Close")}
              </Button>
              <Button asChild className="gap-2">
                <Link to="/reservations/$id" params={{ id: r.id }}>
                  {t("Open Reservation")}
                  <ArrowUpRight className="size-4 rtl:-scale-x-100" />
                </Link>
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function GuestNameButton({ reservation, onOpen }: { reservation: ReservationView; onOpen: (id: string) => void }) {
  return (
    <button
      type="button"
      onClick={() => onOpen(reservation.id)}
      className="text-start font-medium text-primary underline decoration-gold/60 decoration-1 underline-offset-4 transition-colors hover:decoration-gold"
    >
      {reservation.guest.fullName}
    </button>
  );
}
