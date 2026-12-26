import { beforeEach, describe, expect, it } from "vitest";

import { addDaysISO } from "@/lib/dates";
import { auditService, guestService, reservationService, scopeByRole, unitService, userService } from "@/services";
import { getDb, resetDb } from "@/services/mockDb";
import type { User } from "@/types";

const TODAY = new Date().toISOString().slice(0, 10);
const user = (id: string): User => {
  const u = userService.get(id);
  if (!u) throw new Error(`missing user ${id}`);
  return u;
};

describe("Siwar Stays rules", () => {
  beforeEach(() => {
    resetDb(TODAY);
  });

  it("an Area Manager only sees units and reservations assigned to them", () => {
    const manager = user("usr-am-1");
    const units = unitService.list(manager);
    expect(units.length).toBeGreaterThan(0);
    expect(units.every((u) => u.areaManagerId === manager.id)).toBe(true);
    const ids = new Set(units.map((u) => u.id));
    const reservations = reservationService.list(manager);
    expect(reservations.length).toBeGreaterThan(0);
    expect(reservations.every((r) => ids.has(r.unitId))).toBe(true);
    // A reservation in another area cannot be opened by id either.
    const foreign = getDb().reservations.find((r) => !ids.has(r.unitId));
    expect(foreign && reservationService.get(manager, foreign.id)).toBeUndefined();
  });

  it("Super Admin sees everything and housekeepers see nothing on the web", () => {
    expect(scopeByRole(user("usr-hq-1"), getDb().units)).toHaveLength(getDb().units.length);
    expect(scopeByRole(user("usr-hk-1"), getDb().units)).toHaveLength(0);
    expect(scopeByRole(user("usr-hk-1"), getDb().reservations)).toHaveLength(0);
  });

  it("refuses to check in a Not Cleared guest until the override is confirmed, then audits it", () => {
    const admin = user("usr-hq-1");
    const arrival = reservationService
      .arrivals(admin, TODAY)
      .find((r) => r.guest.clearanceStatus === "not_cleared" && r.status === "upcoming");
    if (!arrival) throw new Error("seed needs a Not Cleared arrival today");

    const refused = reservationService.checkIn(admin, arrival.id);
    expect(refused).toEqual({ ok: false, reason: "not_cleared" });
    expect(reservationService.get(admin, arrival.id)?.status).toBe("upcoming");

    const confirmed = reservationService.checkIn(admin, arrival.id, { override: true });
    expect(confirmed.ok).toBe(true);
    expect(reservationService.get(admin, arrival.id)?.status).toBe("checked_in");
    const log = auditService.forEntity(admin, "reservation", arrival.id)[0];
    expect(log?.action).toBe("checkin_override_not_cleared");
    expect(log?.actorId).toBe(admin.id);
  });

  it("clearing a guest on their profile shows on Arrivals and lets check-in through", () => {
    const admin = user("usr-hq-1");
    const before = reservationService
      .arrivals(admin, TODAY)
      .find((r) => r.guest.clearanceStatus === "not_cleared" && r.status === "upcoming");
    if (!before) throw new Error("seed needs a Not Cleared arrival today");

    guestService.setClearance(admin, before.guestId, "cleared");

    const after = reservationService.arrivals(admin, TODAY).find((r) => r.id === before.id);
    expect(after?.guest.clearanceStatus).toBe("cleared");
    expect(reservationService.checkIn(admin, before.id).ok).toBe(true);
  });

  it("only the Super Admin can reassign a unit, and the change is audited", () => {
    const admin = user("usr-hq-1");
    const manager = user("usr-am-1");
    expect(unitService.assignManager(manager, "u-a6", "usr-am-2")).toEqual({ ok: false, reason: "forbidden" });

    expect(unitService.assignManager(admin, "u-a6", "usr-am-2").ok).toBe(true);
    expect(unitService.list(manager).some((u) => u.id === "u-a6")).toBe(false);
    expect(unitService.list(user("usr-am-2")).some((u) => u.id === "u-a6")).toBe(true);
    expect(auditService.forEntity(admin, "unit", "u-a6")[0]?.action).toBe("unit_reassigned");
  });

  it("seed has no double bookings and has arrivals on today and nearby dates", () => {
    const admin = user("usr-hq-1");
    const rows = getDb().reservations.filter((r) => r.status !== "cancelled");
    for (const a of rows) {
      for (const b of rows) {
        if (a.id < b.id && a.unitId === b.unitId) {
          expect(a.checkInDate < b.checkOutDate && b.checkInDate < a.checkOutDate, `${a.id} vs ${b.id}`).toBe(false);
        }
      }
    }
    for (const offset of [-1, 0, 1, 2]) {
      expect(reservationService.arrivals(admin, addDaysISO(TODAY, offset)).length).toBeGreaterThan(0);
    }
  });
});
