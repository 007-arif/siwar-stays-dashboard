import type { MaintenanceTicket, ServiceResult, TicketPriority, TicketStatus, TicketView, User } from "@/types";
import { canAccessUnit, scopeByRole } from "./access";
import { auditService } from "./auditService";
import { commit, getDb, nextId } from "./mockDb";

const rank: Record<TicketPriority, number> = { emergency: 0, high: 1, standard: 2 };

function enrich(rows: MaintenanceTicket[]): TicketView[] {
  const db = getDb();
  const out: TicketView[] = [];
  for (const t of rows) {
    const unit = db.units.find((u) => u.id === t.unitId);
    if (unit) out.push({ ...t, unit, technician: db.technicians.find((x) => x.id === t.assignedTo) ?? null });
  }
  return out;
}

const mine = (user: User, id: string): MaintenanceTicket | undefined =>
  scopeByRole(user, getDb().tickets).find((t) => t.id === id);

export const ticketService = {
  list: (user: User): TicketView[] =>
    enrich(scopeByRole(user, getDb().tickets)).sort(
      (a, b) =>
        Number(a.status === "resolved") - Number(b.status === "resolved") ||
        rank[a.priority] - rank[b.priority] ||
        b.createdAt.localeCompare(a.createdAt),
    ),

  get: (user: User, id: string): TicketView | undefined => {
    const t = mine(user, id);
    return t ? enrich([t])[0] : undefined;
  },

  /** Assigning a technician moves an Open ticket to Assigned. */
  assign(user: User, id: string, technicianId: string | null): ServiceResult<MaintenanceTicket> {
    const t = mine(user, id);
    if (!t) return { ok: false, reason: "not_found" };
    const tech = getDb().technicians.find((x) => x.id === technicianId);
    t.assignedTo = tech?.id ?? null;
    if (t.status !== "resolved") t.status = tech ? "assigned" : "open";
    if (tech && !t.eta) t.eta = new Date(Date.now() + 3 * 3600_000).toISOString();
    auditService.record(user, "ticket_assigned", "ticket", id, tech ? `${id} assigned to ${tech.name}.` : `${id} unassigned.`);
    commit();
    return { ok: true, data: t };
  },

  setStatus(user: User, id: string, status: TicketStatus): ServiceResult<MaintenanceTicket> {
    const t = mine(user, id);
    if (!t) return { ok: false, reason: "not_found" };
    if (status === "assigned" && !t.assignedTo) return { ok: false, reason: "invalid_state" };
    t.status = status;
    auditService.record(user, "ticket_status_changed", "ticket", id, `${id} moved to ${status}.`);
    commit();
    return { ok: true, data: t };
  },

  create(
    user: User,
    input: Pick<MaintenanceTicket, "unitId" | "title" | "description" | "priority" | "source">,
  ): ServiceResult<MaintenanceTicket> {
    if (!canAccessUnit(user, input.unitId)) return { ok: false, reason: "forbidden" };
    const db = getDb();
    const ticket: MaintenanceTicket = {
      ...input,
      id: nextId("MT", db.tickets),
      guestId: null,
      status: "open",
      assignedTo: null,
      eta: null,
      createdAt: new Date().toISOString(),
    };
    db.tickets.push(ticket);
    auditService.record(user, "ticket_created", "ticket", ticket.id, `${ticket.id} created: ${ticket.title}.`);
    commit();
    return { ok: true, data: ticket };
  },
};
