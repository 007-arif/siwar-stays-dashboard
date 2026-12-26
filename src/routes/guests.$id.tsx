import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, BedDouble, CreditCard, MessageCircle, SearchX, ShieldAlert, ShieldCheck, Sparkles, Upload, Wrench, type LucideIcon } from "lucide-react";
import { toast } from "sonner";

import { ClearanceBadge, EmptyState, KpiCard, PageHeader, Panel, Pill } from "@/components/shared/ui";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { useApp } from "@/context/AppContext";
import { useLive } from "@/hooks/useLive";
import { channelMeta } from "@/lib/channels";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";
import { guestService, reservationService, type TimelineEvent } from "@/services";
import type { Channel, GuestDocuments } from "@/types";

export const Route = createFileRoute("/guests/$id")({
  head: () => pageHead("Guest Profile", "Guest clearance control, lifetime value, preferences and activity timeline."),
  component: GuestProfile,
});

const documents: { key: keyof GuestDocuments; label: string }[] = [
  { key: "passportReceived", label: "Passport / National ID copy received" },
  { key: "passportVerified", label: "Passport / ID verified against the guest" },
  { key: "entryStampChecked", label: "Entry stamp / visa checked (foreign guests)" },
  { key: "registrationFormSigned", label: "Guest registration form signed" },
];

const kindIcon: Record<TimelineEvent["kind"], LucideIcon> = { stay: BedDouble, payment: CreditCard, ticket: Wrench, chat: MessageCircle };

function GuestProfile() {
  const { id } = Route.useParams();
  const { t, user, money, fmtDate } = useApp();
  const summary = useLive(() => guestService.get(user, id), [user, id]);
  const timeline = useLive(() => guestService.timeline(user, id), [user, id]);
  const stays = useLive(() => reservationService.forGuest(user, id), [user, id]);

  const back = (
    <Button asChild variant="outline" className="gap-2 bg-card">
      <Link to="/guests">
        <ArrowLeft className="size-4 rtl:rotate-180" />
        {t("Back to Guest CRM")}
      </Link>
    </Button>
  );

  if (!summary) {
    return (
      <>
        <PageHeader eyebrow={t("Guest Profile")} title={t("Guest not found")} actions={back} />
        <Panel>
          <EmptyState icon={SearchX} title={t("Guest not found")} hint={t("This guest does not exist, or has no stays in your assigned area.")} />
        </Panel>
      </>
    );
  }

  const { guest } = summary;
  const cleared = guest.clearanceStatus === "cleared";
  const next = stays.find((r) => r.status === "upcoming");

  const toggle = (value: boolean) => {
    guestService.setClearance(user, guest.id, value ? "cleared" : "not_cleared");
    toast.success(value ? t("{guest} is now Cleared", { guest: guest.fullName }) : t("{guest} is now Not Cleared", { guest: guest.fullName }), {
      description: t("Arrivals and In-House are updated."),
    });
  };

  const describe = (e: TimelineEvent): { title: string; detail: string } => {
    const parts = e.detail.split("|");
    if (e.kind === "stay") {
      const status = parts[0] ?? "";
      const label = { upcoming: "Upcoming stay", checked_in: "Current stay", checked_out: "Past stay", cancelled: "Cancelled stay" }[status] ?? "Stay";
      return {
        title: `${t(label)} · ${e.title}`,
        detail: `${t("{n} nights", { n: parts[1] ?? "" })} · ${channelMeta[parts[2] as Channel]?.label ?? ""} · ${t("until {date}", { date: fmtDate(parts[3] ?? e.timestamp, "d MMM yyyy") })}`,
      };
    }
    if (e.kind === "payment") return { title: `${t("Payment received")} · ${money(e.amountEGP ?? 0)}`, detail: `${e.title} · ${channelMeta[e.detail as Channel]?.label ?? ""}` };
    if (e.kind === "ticket") return { title: `${t("Maintenance ticket")} · ${e.title}`, detail: `${parts[0] ?? ""} · ${t({ open: "Open", assigned: "Assigned", resolved: "Resolved" }[parts[1] ?? ""] ?? "Open")}` };
    return { title: e.title, detail: `${t("Chat log")} · ${channelMeta[e.detail as Channel]?.label ?? ""}` };
  };

  return (
    <>
      <PageHeader
        eyebrow={t("Guest Profile")}
        title={guest.fullName}
        description={`${guest.nationality} · ${guest.email}`}
        actions={
          <>
            {summary.inHouse && <Pill tone="gold">{t("In-House")}</Pill>}
            {back}
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard label={t("Lifetime Value")} value={money(guest.lifetimeValueEGP)} icon={CreditCard} tone="gold" />
        <KpiCard label={t("Total Stays")} value={guest.totalStays} icon={BedDouble} hint={t("{n} completed", { n: summary.pastStays })} />
        <KpiCard label={t("Open Complaints / Tickets")} value={summary.openTickets} icon={Wrench} tone={summary.openTickets > 0 ? "danger" : "primary"} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-1">
          <Panel title={t("Passport / Clearance Control")}>
            <div className="space-y-5 p-5">
              <div className={cn("flex items-center justify-between gap-4 rounded-xl border p-4", cleared ? "bg-success-soft" : "bg-warning-soft")}>
                <div className="flex min-w-0 items-center gap-3">
                  {cleared ? <ShieldCheck className="size-6 shrink-0 text-success" /> : <ShieldAlert className="size-6 shrink-0 text-warning" />}
                  <div className="min-w-0">
                    <ClearanceBadge status={guest.clearanceStatus} />
                    <p className="mt-1 text-xs text-muted-foreground">
                      {cleared ? t("Guest can be checked in without a warning.") : t("Check-in will ask for a confirmed override.")}
                    </p>
                  </div>
                </div>
                <Switch checked={cleared} onCheckedChange={toggle} aria-label={t("Guest is cleared")} />
              </div>

              {next && (
                <p className="text-sm text-muted-foreground">
                  {t("Next arrival: {date} · {unit}", { date: fmtDate(next.checkInDate, "EEE, d MMM"), unit: next.unit.name })}
                </p>
              )}

              <div>
                <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">{t("Document verification checklist")}</p>
                <ul className="space-y-2.5">
                  {documents.map((d) => (
                    <li key={d.key} className="flex items-start gap-3 text-sm">
                      <Checkbox
                        id={`doc-${d.key}`}
                        checked={guest.documents[d.key]}
                        onCheckedChange={(v) => guestService.setDocument(user, guest.id, d.key, v === true)}
                        className="mt-0.5"
                      />
                      <label htmlFor={`doc-${d.key}`}>{t(d.label)}</label>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed bg-muted/50 px-4 py-6 text-center text-sm text-muted-foreground">
                <Upload className="size-5" />
                {t("Passport / ID upload")}
                <span className="text-xs">{t("Document storage will be connected in a later phase.")}</span>
              </div>
            </div>
          </Panel>

          <Panel title={t("Contact & Preferences")}>
            <div className="space-y-4 p-5 text-sm">
              <p dir="ltr" className="rtl:text-end">
                {guest.phone}
              </p>
              <p dir="ltr" className="break-all rtl:text-end">
                {guest.email}
              </p>
              <div className="flex flex-wrap gap-2">
                {guest.preferences.map((p) => (
                  <Pill key={p}>{p}</Pill>
                ))}
              </div>
            </div>
          </Panel>

          <div className="panel border-gold bg-gold-soft p-5">
            <p className="flex items-center gap-2 font-display text-lg text-primary">
              <Sparkles className="size-4 text-gold" />
              {t("AI re-engagement message")}
            </p>
            <Pill tone="gold" className="mt-2">
              {t("Placeholder")}
            </Pill>
            <p className="mt-3 text-sm text-muted-foreground">
              {t("A personalised offer based on this guest's stays and preferences will be suggested here once the AI assistant is connected.")}
            </p>
          </div>
        </div>

        <Panel title={t("Activity Timeline")} className="xl:col-span-2">
          {timeline.length === 0 ? (
            <EmptyState icon={BedDouble} title={t("No activity yet.")} />
          ) : (
            <ol className="p-5">
              {timeline.map((e, i) => {
                const Icon = kindIcon[e.kind];
                const d = describe(e);
                return (
                  <li key={e.id} className="relative flex gap-4 pb-6 last:pb-0">
                    {i < timeline.length - 1 && <span className="absolute bottom-0 start-[17px] top-9 w-px bg-border" />}
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full border bg-card text-primary">
                      <Icon className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{d.title}</p>
                      <p className="text-sm text-muted-foreground">{d.detail}</p>
                    </div>
                    <time className="shrink-0 text-xs text-muted-foreground">{fmtDate(e.timestamp, "d MMM yyyy")}</time>
                  </li>
                );
              })}
            </ol>
          )}
        </Panel>
      </div>
    </>
  );
}
