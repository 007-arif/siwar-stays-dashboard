import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, LogOut, SearchX, UserRound } from "lucide-react";
import { toast } from "sonner";

import { CheckInButton } from "@/components/shared/CheckInButton";
import { ChannelBadge, ClearanceBadge, EmptyState, Field, PageHeader, Panel, Pill, type Tone } from "@/components/shared/ui";
import { Button } from "@/components/ui/button";
import { useApp } from "@/context/AppContext";
import { useLive } from "@/hooks/useLive";
import { pageHead } from "@/lib/head";
import { auditService, reservationService, userService } from "@/services";
import type { ReservationStatus } from "@/types";

export const Route = createFileRoute("/reservations/$id")({
  head: ({ params }) => pageHead(`Reservation ${params.id}`, "Full reservation details: stay, payment, channel reference and audit trail."),
  component: ReservationDetails,
});

const statusMeta: Record<ReservationStatus, { label: string; tone: Tone }> = {
  upcoming: { label: "Upcoming", tone: "neutral" },
  checked_in: { label: "Checked in", tone: "success" },
  checked_out: { label: "Checked out", tone: "neutral" },
  cancelled: { label: "Cancelled", tone: "danger" },
};

function ReservationDetails() {
  const { id } = Route.useParams();
  const { t, user, money, fmtDate } = useApp();
  const r = useLive(() => reservationService.get(user, id), [user, id]);
  const logs = useLive(() => auditService.forEntity(user, "reservation", id), [user, id]);

  const back = (
    <Button asChild variant="outline" className="gap-2 bg-card">
      <Link to="/front-desk/arrivals">
        <ArrowLeft className="size-4 rtl:rotate-180" />
        {t("Back to Arrivals")}
      </Link>
    </Button>
  );

  if (!r) {
    return (
      <>
        <PageHeader eyebrow={t("Reservation")} title={id} actions={back} />
        <Panel>
          <EmptyState icon={SearchX} title={t("Reservation not found")} hint={t("It does not exist, or it belongs to a unit outside your assigned area.")} />
        </Panel>
      </>
    );
  }

  const balance = r.totalAmountEGP - r.amountPaidEGP;
  const status = statusMeta[r.status];
  const checkOut = () => {
    const result = reservationService.checkOut(user, r.id);
    if (result.ok) toast.success(t("{guest} checked out of {unit}", { guest: r.guest.fullName, unit: r.unit.name }));
  };

  return (
    <>
      <PageHeader
        eyebrow={`${t("Reservation")} ${r.id}`}
        title={r.guest.fullName}
        description={`${r.unit.name} · ${r.unit.building}`}
        actions={
          <>
            {back}
            {r.status === "checked_in" ? (
              <Button className="gap-2" onClick={checkOut}>
                <LogOut className="size-4 rtl:rotate-180" />
                {t("Check-out")}
              </Button>
            ) : (
              <CheckInButton reservation={r} />
            )}
          </>
        }
      />
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Panel title={t("Stay")} action={<Pill tone={status.tone}>{t(status.label)}</Pill>}>
            <dl className="grid gap-x-6 gap-y-5 p-5 sm:grid-cols-2 lg:grid-cols-3">
              <Field label={t("Check-in")}>
                {fmtDate(r.checkInDate)} · <span dir="ltr">{r.checkInTime}</span>
              </Field>
              <Field label={t("Check-out")}>
                {fmtDate(r.checkOutDate)} · <span dir="ltr">{r.checkOutTime}</span>
              </Field>
              <Field label={t("Nights")}>{r.nights}</Field>
              <Field label={t("Unit")}>{r.unit.name}</Field>
              <Field label={t("Building / Floor / Room")}>
                {r.unit.building} · {r.unit.floor} · {r.unit.room}
              </Field>
              <Field label={t("Booking Date")}>{fmtDate(r.bookingDate)}</Field>
              <Field label={t("Notes")} className="sm:col-span-2 lg:col-span-3">
                <span className="font-normal text-muted-foreground">{r.notes || t("No notes.")}</span>
              </Field>
            </dl>
          </Panel>

          <Panel title={t("Channel & sync")}>
            <dl className="grid gap-x-6 gap-y-5 p-5 sm:grid-cols-3">
              <Field label={t("Channel")}>
                <ChannelBadge channel={r.channel} />
              </Field>
              <Field label={t("Channel reference")}>
                <span dir="ltr">{r.externalRef}</span>
              </Field>
              <Field label={t("Idempotency key")}>
                <code dir="ltr" className="break-all rounded bg-muted px-1.5 py-0.5 text-xs font-normal">
                  {r.idempotencyKey}
                </code>
              </Field>
            </dl>
          </Panel>

          <Panel title={t("Audit trail")}>
            {logs.length === 0 ? (
              <p className="p-5 text-sm text-muted-foreground">{t("No recorded actions for this reservation yet.")}</p>
            ) : (
              <ul className="divide-y">
                {logs.map((l) => (
                  <li key={l.id} className="flex flex-col gap-1 px-5 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                    <span className="flex items-center gap-2">
                      {l.action === "checkin_override_not_cleared" && <Pill tone="danger">{t("Override")}</Pill>}
                      {l.details}
                    </span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {userService.get(l.actorId)?.name} · {fmtDate(l.timestamp, "d MMM, HH:mm")}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title={t("Payment")}>
            <div className="space-y-4 p-5">
              <div className="rounded-xl bg-primary px-5 py-4 text-primary-foreground">
                <p className="text-xs uppercase tracking-wider text-primary-foreground/70">{t("Amount Paid")}</p>
                <p className="mt-1 font-display text-3xl">{money(r.amountPaidEGP)}</p>
              </div>
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">{t("Total")}</dt>
                  <dd className="font-medium">{money(r.totalAmountEGP)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">{t("Balance due")}</dt>
                  <dd>{balance > 0 ? <Pill tone="warning">{money(balance)}</Pill> : <Pill tone="success">{t("Paid in full")}</Pill>}</dd>
                </div>
              </dl>
            </div>
          </Panel>

          <Panel title={t("Guest")}>
            <div className="space-y-4 p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{r.guest.fullName}</p>
                  <p className="truncate text-sm text-muted-foreground" dir="ltr">
                    {r.guest.phone}
                  </p>
                </div>
                <ClearanceBadge status={r.guest.clearanceStatus} />
              </div>
              <Button asChild variant="outline" className="w-full gap-2 bg-card">
                <Link to="/guests/$id" params={{ id: r.guest.id }}>
                  <UserRound className="size-4" />
                  {t("Open Guest Profile")}
                </Link>
              </Button>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
