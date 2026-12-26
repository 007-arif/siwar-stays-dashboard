import { createFileRoute, Link } from "@tanstack/react-router";
import { Search, Users } from "lucide-react";

import { ClearanceBadge, EmptyState, PageHeader, Panel, Pill } from "@/components/shared/ui";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useApp } from "@/context/AppContext";
import { useLive } from "@/hooks/useLive";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";
import { guestService, type GuestFilter } from "@/services";

const filters: { id: GuestFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "not_cleared", label: "Not Cleared" },
  { id: "inactive_90", label: "No stay in 90+ days" },
  { id: "stays_2", label: "2+ past stays" },
  { id: "stays_3", label: "3+ past stays" },
];
const isFilter = (v: unknown): v is GuestFilter => filters.some((f) => f.id === v);

export const Route = createFileRoute("/guests/")({
  validateSearch: (search: Record<string, unknown>): { filter?: GuestFilter; q?: string } => {
    const filter = search["filter"];
    const q = search["q"];
    return {
      ...(isFilter(filter) && filter !== "all" ? { filter } : {}),
      ...(typeof q === "string" && q ? { q: q.slice(0, 80) } : {}),
    };
  },
  head: () => pageHead("Guest CRM", "Guest directory with clearance, stay history and lifetime value."),
  component: Guests,
});

function Guests() {
  const { t, user, money, fmtDate } = useApp();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const filter = search.filter ?? "all";
  const q = search.q ?? "";
  const rows = useLive(() => guestService.list(user, filter, q), [user, filter, q]);
  const counts = useLive(() => guestService.counts(user), [user]);

  const update = (next: { filter?: GuestFilter; q?: string }) => {
    const f = next.filter ?? filter;
    const query = next.q ?? q;
    navigate({ to: ".", search: { ...(f !== "all" ? { filter: f } : {}), ...(query ? { q: query } : {}) }, replace: true });
  };

  return (
    <>
      <PageHeader
        eyebrow={t("Guests")}
        title={t("Guest CRM")}
        description={t("Every guest in one directory. Open a profile to manage clearance, documents and history.")}
        actions={
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => update({ q: e.target.value })} placeholder={t("Search name, phone or email")} aria-label={t("Search guests")} className="bg-card ps-9" />
          </div>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {filters.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={filter === f.id}
            onClick={() => update({ filter: f.id })}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-sm transition-colors",
              filter === f.id ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-accent",
            )}
          >
            {t(f.label)} · {counts[f.id]}
          </button>
        ))}
      </div>

      <Panel>
        {rows.length === 0 ? (
          <EmptyState icon={Users} title={t("No guests match this filter.")} />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("Guest Name")}</TableHead>
                <TableHead>{t("Phone")}</TableHead>
                <TableHead>{t("Clearance Status")}</TableHead>
                <TableHead>{t("Past Stays")}</TableHead>
                <TableHead>{t("Last Stay")}</TableHead>
                <TableHead className="text-end">{t("Lifetime Value")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((s) => (
                <TableRow key={s.guest.id}>
                  <TableCell>
                    <Link to="/guests/$id" params={{ id: s.guest.id }} className="font-medium text-primary underline decoration-gold/60 underline-offset-4 hover:decoration-gold">
                      {s.guest.fullName}
                    </Link>
                    <span className="ms-2 inline-flex gap-1 align-middle">
                      {s.inHouse && <Pill tone="gold">{t("In-House")}</Pill>}
                      {s.openTickets > 0 && <Pill tone="danger">{t("{n} open tickets", { n: s.openTickets })}</Pill>}
                    </span>
                  </TableCell>
                  <TableCell dir="ltr" className="whitespace-nowrap rtl:text-end">
                    {s.guest.phone}
                  </TableCell>
                  <TableCell>
                    <ClearanceBadge status={s.guest.clearanceStatus} />
                  </TableCell>
                  <TableCell>{s.pastStays}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {s.lastStayDate ? (
                      <>
                        {fmtDate(s.lastStayDate, "d MMM yyyy")}
                        <span className="text-muted-foreground"> · {t("{n} days ago", { n: s.daysSinceLastStay ?? 0 })}</span>
                      </>
                    ) : (
                      <span className="text-muted-foreground">{t("First stay")}</span>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-end font-medium">{money(s.guest.lifetimeValueEGP)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>
    </>
  );
}
