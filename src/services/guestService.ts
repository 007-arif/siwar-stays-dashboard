import { diffDays, todayISO } from "@/lib/dates";
import type { ClearanceStatus, Guest, GuestDocuments, ISODate, ISODateTime, ServiceResult, User } from "@/types";
import { scopeByRole } from "./access";
import { auditService } from "./auditService";
import { commit, getDb } from "./mockDb";

export interface GuestSummary {
  guest: Guest;
  pastStays: number;
  lastStayDate: ISODate | null;
  daysSinceLastStay: number | null;
  inHouse: boolean;
  hasUpcoming: boolean;
  openTickets: number;
}

export type GuestFilter = "all" | "not_cleared" | "inactive_90" | "stays_2" | "stays_3";

export interface TimelineEvent {
  id: string;
  kind: "stay" | "payment" | "ticket" | "chat";
  title: string;
  detail: string;
  amountEGP?: number;
  timestamp: ISODateTime;
}

/** Guests are visible through the reservations the user is allowed to see. */
function visibleGuestIds(user: User): Set<string> {
  return new Set(scopeByRole(user, getDb().reservations).map((r) => r.guestId));
}

function summarise(user: User, guest: Guest): GuestSummary {
  const db = getDb();
  const stays = scopeByRole(user, db.reservations).filter((r) => r.guestId === guest.id);
  const past = stays.filter((r) => r.status === "checked_out");
  const lastStayDate = past.reduce<ISODate | null>(
    (max, r) => (max === null || r.checkOutDate > max ? r.checkOutDate : max),
    null,
  );
  return {
    guest,
    pastStays: past.length,
    lastStayDate,
    daysSinceLastStay: lastStayDate ? diffDays(todayISO(), lastStayDate) : null,
    inHouse: stays.some((r) => r.status === "checked_in"),
    hasUpcoming: stays.some((r) => r.status === "upcoming"),
    openTickets: scopeByRole(user, db.tickets).filter(
      (t) => t.guestId === guest.id && t.status !== "resolved",
    ).length,
  };
}

const matches = (s: GuestSummary, filter: GuestFilter): boolean => {
  switch (filter) {
    case "not_cleared":
      return s.guest.clearanceStatus === "not_cleared";
    case "inactive_90":
      return !s.inHouse && !s.hasUpcoming && s.daysSinceLastStay !== null && s.daysSinceLastStay >= 90;
    case "stays_2":
      return s.pastStays >= 2;
    case "stays_3":
      return s.pastStays >= 3;
    default:
      return true;
  }
};

export const guestService = {
  list(user: User, filter: GuestFilter = "all", query = ""): GuestSummary[] {
    const ids = visibleGuestIds(user);
    const q = query.trim().toLowerCase();
    return getDb()
      .guests.filter((g) => ids.has(g.id))
      .map((g) => summarise(user, g))
      .filter((s) => matches(s, filter))
      .filter(
        (s) =>
          !q ||
          s.guest.fullName.toLowerCase().includes(q) ||
          s.guest.phone.includes(q) ||
          s.guest.email.toLowerCase().includes(q),
      )
      .sort((a, b) => a.guest.fullName.localeCompare(b.guest.fullName));
  },

  counts(user: User): Record<GuestFilter, number> {
    const all = this.list(user);
    const count = (f: GuestFilter) => all.filter((s) => matches(s, f)).length;
    return {
      all: all.length,
      not_cleared: count("not_cleared"),
      inactive_90: count("inactive_90"),
      stays_2: count("stays_2"),
      stays_3: count("stays_3"),
    };
  },

  get(user: User, id: string): GuestSummary | undefined {
    if (!visibleGuestIds(user).has(id)) return undefined;
    const guest = getDb().guests.find((g) => g.id === id);
    return guest ? summarise(user, guest) : undefined;
  },

  /** The single source of truth for clearance: Arrivals, In-House and check-in all read it. */
  setClearance(user: User, id: string, status: ClearanceStatus): ServiceResult<Guest> {
    const summary = this.get(user, id);
    if (!summary) return { ok: false, reason: "not_found" };
    const guest = summary.guest;
    if (guest.clearanceStatus !== status) {
      guest.clearanceStatus = status;
      auditService.record(
        user,
        "guest_clearance_changed",
        "guest",
        id,
        `${guest.fullName} marked ${status === "cleared" ? "Cleared" : "Not Cleared"}.`,
      );
      commit();
    }
    return { ok: true, data: guest };
  },

  setDocument(user: User, id: string, key: keyof GuestDocuments, value: boolean): ServiceResult<Guest> {
    const summary = this.get(user, id);
    if (!summary) return { ok: false, reason: "not_found" };
    const guest = summary.guest;
    guest.documents[key] = value;
    guest.passportVerified = guest.documents.passportVerified;
    auditService.record(user, "guest_document_updated", "guest", id, `${guest.fullName}: ${key} set to ${value ? "yes" : "no"}.`);
    commit();
    return { ok: true, data: guest };
  },

  /** Unified activity: stays, payments, maintenance tickets and chat logs, newest first. */
  timeline(user: User, id: string): TimelineEvent[] {
    if (!visibleGuestIds(user).has(id)) return [];
    const db = getDb();
    const events: TimelineEvent[] = [];
    for (const r of scopeByRole(user, db.reservations).filter((x) => x.guestId === id)) {
      const unit = db.units.find((u) => u.id === r.unitId);
      events.push({
        id: `stay-${r.id}`,
        kind: "stay",
        title: unit?.name ?? r.unitId,
        detail: `${r.status}|${r.nights}|${r.channel}|${r.checkOutDate}`,
        timestamp: `${r.checkInDate}T${r.checkInTime}:00`,
      });
      if (r.amountPaidEGP > 0) {
        events.push({
          id: `pay-${r.id}`,
          kind: "payment",
          title: r.id,
          detail: r.channel,
          amountEGP: r.amountPaidEGP,
          timestamp: `${r.bookingDate}T10:00:00`,
        });
      }
    }
    for (const t of scopeByRole(user, db.tickets).filter((x) => x.guestId === id)) {
      events.push({ id: `tkt-${t.id}`, kind: "ticket", title: t.title, detail: `${t.id}|${t.status}`, timestamp: t.createdAt });
    }
    for (const c of db.chatLogs.filter((x) => x.guestId === id)) {
      events.push({ id: c.id, kind: "chat", title: c.summary, detail: c.channel, timestamp: c.timestamp });
    }
    return events.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  },
};
