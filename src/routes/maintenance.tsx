import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, ImageOff, Plus, Siren, Sparkles, UserCog, Wrench } from "lucide-react";
import { toast } from "sonner";

import { EmptyState, Field, KpiCard, PageHeader, Panel, Pill, type Tone } from "@/components/shared/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { useApp } from "@/context/AppContext";
import { useLive } from "@/hooks/useLive";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";
import { ticketService, unitService, userService } from "@/services";
import type { TicketPriority, TicketSource, TicketStatus } from "@/types";

const statuses: TicketStatus[] = ["open", "assigned", "resolved"];
const isStatus = (v: unknown): v is TicketStatus => statuses.some((s) => s === v);

export const Route = createFileRoute("/maintenance")({
  validateSearch: (search: Record<string, unknown>): { status?: TicketStatus } => {
    const status = search["status"];
    return isStatus(status) ? { status } : {};
  },
  head: () => pageHead("AI Maintenance & Tickets", "Maintenance tickets by unit, priority, technician and status."),
  component: Maintenance,
});

const priorityMeta: Record<TicketPriority, { label: string; tone: Tone }> = {
  emergency: { label: "Emergency", tone: "danger" },
  high: { label: "High", tone: "warning" },
  standard: { label: "Standard", tone: "neutral" },
};
const statusMeta: Record<TicketStatus, { label: string; tone: Tone }> = {
  open: { label: "Open", tone: "danger" },
  assigned: { label: "Assigned", tone: "warning" },
  resolved: { label: "Resolved", tone: "success" },
};
const sourceLabel: Record<TicketSource, string> = { whatsapp: "WhatsApp", manual: "Manual", inspection: "Inspection" };
const UNASSIGNED = "none";

function Maintenance() {
  const { t, user, fmtDate, dir } = useApp();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [selected, setSelected] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const all = useLive(() => ticketService.list(user), [user]);
  const ticket = useLive(() => (selected ? ticketService.get(user, selected) : undefined), [user, selected]);
  const rows = search.status ? all.filter((x) => x.status === search.status) : all;
  const count = (s: TicketStatus) => all.filter((x) => x.status === s).length;
  const technicians = userService.technicians();

  const setFilter = (s: TicketStatus | null) => navigate({ to: ".", search: s ? { status: s } : {}, replace: true });

  return (
    <>
      <PageHeader
        eyebrow={t("Maintenance")}
        title={t("AI Maintenance & Tickets")}
        description={t("Every reported issue by unit, with priority, technician, ETA and status.")}
        actions={
          <Button className="gap-2" onClick={() => setCreating(true)}>
            <Plus className="size-4" />
            {t("New Ticket")}
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label={t("Open")} value={count("open")} icon={Wrench} tone="danger" />
        <KpiCard label={t("Assigned")} value={count("assigned")} icon={UserCog} tone="warning" />
        <KpiCard label={t("Resolved")} value={count("resolved")} icon={CheckCircle2} />
        <KpiCard label={t("Emergency")} value={all.filter((x) => x.priority === "emergency" && x.status !== "resolved").length} icon={Siren} tone="gold" hint={t("Unresolved")} />
      </div>

      <div className="mb-4 mt-6 flex flex-wrap gap-2">
        {([null, ...statuses] as const).map((s) => (
          <button
            key={s ?? "all"}
            type="button"
            onClick={() => setFilter(s)}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-sm transition-colors",
              (search.status ?? null) === s ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-accent",
            )}
          >
            {s ? t(statusMeta[s].label) : t("All")} · {s ? count(s) : all.length}
          </button>
        ))}
      </div>

      <Panel>
        {rows.length === 0 ? (
          <EmptyState icon={Wrench} title={t("No tickets here.")} />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("Ticket ID")}</TableHead>
                <TableHead>{t("Issue Summary")}</TableHead>
                <TableHead>{t("Unit (Building / Floor / Room)")}</TableHead>
                <TableHead>{t("Priority")}</TableHead>
                <TableHead>{t("Source")}</TableHead>
                <TableHead>{t("Assigned Technician")}</TableHead>
                <TableHead>{t("ETA")}</TableHead>
                <TableHead>{t("Status")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((x) => (
                <TableRow key={x.id} className="cursor-pointer" onClick={() => setSelected(x.id)}>
                  <TableCell>
                    <button type="button" className="font-medium text-primary underline decoration-gold/60 underline-offset-4" onClick={() => setSelected(x.id)}>
                      {x.id}
                    </button>
                  </TableCell>
                  <TableCell className="min-w-[220px]">{x.title}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {x.unit.building} / {x.unit.floor} / {x.unit.room}
                  </TableCell>
                  <TableCell>
                    <Pill tone={priorityMeta[x.priority].tone}>{t(priorityMeta[x.priority].label)}</Pill>
                  </TableCell>
                  <TableCell>{t(sourceLabel[x.source])}</TableCell>
                  <TableCell className="whitespace-nowrap">{x.technician?.name ?? <span className="text-muted-foreground">{t("Unassigned")}</span>}</TableCell>
                  <TableCell className="whitespace-nowrap">{x.eta ? fmtDate(x.eta, "d MMM, HH:mm") : "—"}</TableCell>
                  <TableCell>
                    <Pill tone={statusMeta[x.status].tone}>{t(statusMeta[x.status].label)}</Pill>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>

      <Sheet open={selected !== null} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent side={dir === "rtl" ? "left" : "right"} className="w-full overflow-y-auto sm:max-w-md">
          {ticket && (
            <>
              <SheetHeader className="text-start">
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-gold">{ticket.id}</p>
                <SheetTitle className="font-display text-2xl text-primary">{ticket.title}</SheetTitle>
                <SheetDescription>{ticket.description}</SheetDescription>
              </SheetHeader>
              <div className="mt-5 space-y-5">
                <div className="flex flex-wrap gap-2">
                  <Pill tone={priorityMeta[ticket.priority].tone}>{t(priorityMeta[ticket.priority].label)}</Pill>
                  <Pill tone={statusMeta[ticket.status].tone}>{t(statusMeta[ticket.status].label)}</Pill>
                  <Pill>{t(sourceLabel[ticket.source])}</Pill>
                </div>
                <dl className="grid grid-cols-2 gap-4">
                  <Field label={t("Unit")}>{ticket.unit.name}</Field>
                  <Field label={t("Building / Floor / Room")}>
                    {ticket.unit.building} / {ticket.unit.floor} / {ticket.unit.room}
                  </Field>
                  <Field label={t("Reported")}>{fmtDate(ticket.createdAt, "d MMM, HH:mm")}</Field>
                  <Field label={t("ETA")}>{ticket.eta ? fmtDate(ticket.eta, "d MMM, HH:mm") : "—"}</Field>
                </dl>

                <div>
                  <Label htmlFor="tech">{t("Assigned Technician")}</Label>
                  <Select
                    value={ticket.assignedTo ?? UNASSIGNED}
                    onValueChange={(v) => {
                      ticketService.assign(user, ticket.id, v === UNASSIGNED ? null : v);
                      toast.success(t("Assignment updated"));
                    }}
                  >
                    <SelectTrigger id="tech" className="mt-1.5 bg-card">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={UNASSIGNED}>{t("Unassigned")}</SelectItem>
                      {technicians.map((tech) => (
                        <SelectItem key={tech.id} value={tech.id}>
                          {tech.name} · {tech.specialty}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex aspect-video flex-col items-center justify-center gap-2 rounded-lg border border-dashed bg-muted/50 text-sm text-muted-foreground">
                  <ImageOff className="size-6" />
                  {t("No photo attached yet")}
                </div>

                <div className="rounded-lg border bg-gold-soft p-4">
                  <p className="flex items-center gap-2 text-sm font-medium text-primary">
                    <Sparkles className="size-4 text-gold" />
                    {t("AI diagnostic notes")}
                    <Pill tone="gold" className="ms-auto">
                      {t("Placeholder")}
                    </Pill>
                  </p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {t("Likely cause, parts needed and similar past tickets will appear here once the AI assistant is connected.")}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {ticket.status !== "resolved" ? (
                    <Button
                      className="gap-2"
                      onClick={() => {
                        ticketService.setStatus(user, ticket.id, "resolved");
                        toast.success(t("Ticket resolved"));
                      }}
                    >
                      <CheckCircle2 className="size-4" />
                      {t("Mark Resolved")}
                    </Button>
                  ) : (
                    <Button variant="outline" className="bg-card" onClick={() => ticketService.setStatus(user, ticket.id, ticket.assignedTo ? "assigned" : "open")}>
                      {t("Reopen")}
                    </Button>
                  )}
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {creating && <NewTicketDialog onClose={() => setCreating(false)} />}
    </>
  );
}

function NewTicketDialog({ onClose }: { onClose: () => void }) {
  const { t, user } = useApp();
  const units = unitService.list(user);
  const [unitId, setUnitId] = useState(units[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TicketPriority>("standard");
  const [source, setSource] = useState<TicketSource>("manual");

  const save = () => {
    const result = ticketService.create(user, { unitId, title: title.trim(), description: description.trim(), priority, source });
    if (result.ok) {
      toast.success(t("Ticket {id} created", { id: result.data.id }));
      onClose();
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-display text-2xl text-primary">{t("New Ticket")}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label htmlFor="nt-title">{t("Issue Summary")}</Label>
            <Input id="nt-title" className="mt-1.5 bg-card" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="nt-unit">{t("Unit")}</Label>
            <Select value={unitId} onValueChange={setUnitId}>
              <SelectTrigger id="nt-unit" className="mt-1.5 bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {units.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="nt-priority">{t("Priority")}</Label>
              <Select value={priority} onValueChange={(v) => setPriority(v as TicketPriority)}>
                <SelectTrigger id="nt-priority" className="mt-1.5 bg-card">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(priorityMeta) as TicketPriority[]).map((p) => (
                    <SelectItem key={p} value={p}>
                      {t(priorityMeta[p].label)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="nt-source">{t("Source")}</Label>
              <Select value={source} onValueChange={(v) => setSource(v as TicketSource)}>
                <SelectTrigger id="nt-source" className="mt-1.5 bg-card">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(sourceLabel) as TicketSource[]).map((s) => (
                    <SelectItem key={s} value={s}>
                      {t(sourceLabel[s])}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label htmlFor="nt-desc">{t("Details")}</Label>
            <Textarea id="nt-desc" className="mt-1.5 bg-card" value={description} maxLength={500} onChange={(e) => setDescription(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t("Cancel")}
          </Button>
          <Button disabled={!title.trim() || !unitId} onClick={save}>
            {t("Create Ticket")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
