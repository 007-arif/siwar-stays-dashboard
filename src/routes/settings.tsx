import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Bell, Building, Globe, Home, Lock, MapPin, MessageCircle, Plane, ScrollText, type LucideIcon } from "lucide-react";

import { EmptyState, PageHeader, Panel, Pill } from "@/components/shared/ui";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useApp, type Lang } from "@/context/AppContext";
import { useLive } from "@/hooks/useLive";
import { currencies, isCurrency, type CurrencyCode } from "@/lib/currency";
import { featureFlagMeta, featureFlags, type FeatureFlag } from "@/lib/featureFlags";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";
import { auditService, userService } from "@/services";
import type { AuditAction } from "@/types";

export const Route = createFileRoute("/settings")({
  head: () => pageHead("Settings", "Language, currency, feature flags, integrations and the audit log."),
  component: Settings,
});

const integrations: { name: string; purpose: string; icon: LucideIcon }[] = [
  { name: "Airbnb", purpose: "Reservations, calendar sync and guest messages", icon: Home },
  { name: "Booking.com", purpose: "Reservations, calendar sync and guest messages", icon: Building },
  { name: "Agoda", purpose: "Reservations and calendar sync", icon: Plane },
  { name: "WhatsApp", purpose: "Guest inquiries and maintenance reports", icon: MessageCircle },
  { name: "Maps / GPS", purpose: "Live location of field staff", icon: MapPin },
  { name: "Push Notifications", purpose: "Task alerts for the Mobile Ops App", icon: Bell },
];

const actionLabel: Record<AuditAction, string> = {
  checkin_override_not_cleared: "Check-in override (Not Cleared)",
  check_in: "Check-in",
  check_out: "Check-out",
  guest_clearance_changed: "Clearance changed",
  guest_document_updated: "Document updated",
  unit_reassigned: "Unit reassigned",
  unit_updated: "Unit updated",
  unit_created: "Unit created",
  ticket_created: "Ticket created",
  ticket_assigned: "Ticket assigned",
  ticket_status_changed: "Ticket status changed",
};
const overrideActions: AuditAction[] = ["checkin_override_not_cleared", "unit_reassigned"];

function Settings() {
  const { t, user, lang, setLang, currency, setCurrency, fmtDate } = useApp();
  const [onlyOverrides, setOnlyOverrides] = useState(false);
  const logs = useLive(() => auditService.list(user), [user]);
  const shown = onlyOverrides ? logs.filter((l) => overrideActions.includes(l.action)) : logs;

  return (
    <>
      <PageHeader eyebrow={t("Workspace")} title={t("Settings")} description={t("Language, currency, module switches, integrations and the audit trail.")} />

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title={t("Language & Currency")}>
          <div className="grid gap-5 p-5 sm:grid-cols-2">
            <div>
              <Label htmlFor="set-lang" className="flex items-center gap-2">
                <Globe className="size-4 text-gold" />
                {t("Language")}
              </Label>
              <Select value={lang} onValueChange={(v) => setLang(v as Lang)}>
                <SelectTrigger id="set-lang" className="mt-1.5 bg-card">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="en">English (LTR)</SelectItem>
                  <SelectItem value="ar">العربية (RTL)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="set-cur">{t("Display currency")}</Label>
              <Select value={currency} onValueChange={(v) => isCurrency(v) && setCurrency(v)}>
                <SelectTrigger id="set-cur" className="mt-1.5 bg-card">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(currencies) as CurrencyCode[]).map((c) => (
                    <SelectItem key={c} value={c}>
                      {currencies[c].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="mt-1.5 text-xs text-muted-foreground">{t("Amounts are stored in EGP. Other currencies use indicative rates.")}</p>
            </div>
          </div>
        </Panel>

        <Panel title={t("Feature Flags")}>
          <ul className="divide-y">
            {(Object.keys(featureFlags) as FeatureFlag[]).map((flag) => {
              const on = featureFlags[flag];
              return (
                <li key={flag} className="flex items-center justify-between gap-4 px-5 py-4">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-medium">
                      {t(featureFlagMeta[flag].title)}
                      <Pill tone={on ? "success" : "warning"}>{on ? t("ON") : t("OFF")}</Pill>
                    </p>
                    <code dir="ltr" className="mt-1 inline-block rounded bg-muted px-1.5 py-0.5 text-xs">
                      {flag} = {String(on)}
                    </code>
                    <p className="mt-1 text-sm text-muted-foreground">{t(featureFlagMeta[flag].description)}</p>
                  </div>
                  <div className="flex shrink-0 flex-col items-center gap-1">
                    <Switch checked={on} disabled aria-label={flag} />
                    <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                      <Lock className="size-3" />
                      {t("Locked in Phase 1")}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>

      <Panel title={t("Integrations")} className="mt-6">
        <div className="grid gap-px bg-border sm:grid-cols-2 xl:grid-cols-3">
          {integrations.map((i) => (
            <div key={i.name} className="flex items-start gap-3 bg-card p-5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                <i.icon className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-medium">{t(i.name)}</p>
                <p className="text-sm text-muted-foreground">{t(i.purpose)}</p>
                <Pill className="mt-2">{t("Not connected")}</Pill>
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <Panel
        title={t("Audit Log")}
        className="mt-6"
        action={
          <div className="flex gap-2">
            {[false, true].map((v) => (
              <button
                key={String(v)}
                type="button"
                aria-pressed={onlyOverrides === v}
                onClick={() => setOnlyOverrides(v)}
                className={cn(
                  "rounded-full border px-3 py-1 text-sm transition-colors",
                  onlyOverrides === v ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-accent",
                )}
              >
                {v ? t("Overrides only") : t("All activity")}
              </button>
            ))}
          </div>
        }
      >
        {shown.length === 0 ? (
          <EmptyState icon={ScrollText} title={t("Nothing recorded yet.")} />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("When")}</TableHead>
                <TableHead>{t("Who")}</TableHead>
                <TableHead>{t("Action")}</TableHead>
                <TableHead>{t("Record")}</TableHead>
                <TableHead>{t("Details")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((l) => (
                <TableRow key={l.id}>
                  <TableCell className="whitespace-nowrap">{fmtDate(l.timestamp, "d MMM yyyy, HH:mm")}</TableCell>
                  <TableCell className="whitespace-nowrap">{userService.get(l.actorId)?.name ?? l.actorId}</TableCell>
                  <TableCell>
                    <Pill tone={l.action === "checkin_override_not_cleared" ? "danger" : l.action === "unit_reassigned" ? "warning" : "neutral"}>
                      {t(actionLabel[l.action])}
                    </Pill>
                  </TableCell>
                  <TableCell dir="ltr" className="whitespace-nowrap rtl:text-end">
                    {l.entityId}
                  </TableCell>
                  <TableCell className="min-w-[260px] text-muted-foreground">{l.details}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>
    </>
  );
}
