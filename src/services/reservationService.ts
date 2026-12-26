import { addDaysISO, todayISO } from "@/lib/dates";
import type { ISODate, Reservation, ReservationView, ServiceResult, User } from "@/types";
import { scopeByRole } from "./access";
import { auditService } from "./auditService";
import { commit, getDb } from "./mockDb";

function enrich(rows: Reservation[]): ReservationView[] {
  const db = getDb();
  const out: ReservationView[] = [];
  for (const r of rows) {
    const guest = db.guests.find((g) => g.id === r.guestId);
    const unit = db.units.find((u) => u.id === r.unitId);
    if (guest && unit) out.push({ ...r, guest, unit });
  }
  return out;
}

const visible = (user: User): Reservation[] => scopeByRole(user, getDb().reservations);
const active = (user: User): Reservation[] => visible(user).filter((r) => r.status !== "cancelled");
const byUnit = (a: ReservationView, b: ReservationView) => a.unit.name.localeCompare(b.unit.name);

export const reservationService = {
  list: (user: User): ReservationView[] => enrich(visible(user)),

  get(user: User, id: string): ReservationView | undefined {
    return enrich(visible(user).filter((r) => r.id === id))[0];
  },

  arrivals: (user: User, date: ISODate): ReservationView[] =>
    enrich(active(user).filter((r) => r.checkInDate === date)).sort(byUnit),

  departures: (user: User, date: ISODate): ReservationView[] =>
    enrich(active(user).filter((r) => r.checkOutDate === date)).sort(byUnit),

  /** Guests physically inside units right now. */
  inHouse: (user: User): ReservationView[] =>
    enrich(visible(user).filter((r) => r.status === "checked_in")).sort((a, b) =>
      a.checkOutDate.localeCompare(b.checkOutDate),
    ),

  /** In-house for any date: live status for today, booked nights for other days. */
  inHouseOn(user: User, date: ISODate): ReservationView[] {
    if (date === todayISO()) return this.inHouse(user);
    return enrich(active(user).filter((r) => r.checkInDate <= date && date < r.checkOutDate)).sort(byUnit);
  },

  /** Arrivals on `date` that cannot be checked in cleanly yet. */
  pendingClearance(user: User, date: ISODate): ReservationView[] {
    return this.arrivals(user, date).filter(
      (r) => r.status === "upcoming" && r.guest.clearanceStatus === "not_cleared",
    );
  },

  /** Reservations touching the window [start, start + days). */
  inRange(user: User, start: ISODate, days: number): ReservationView[] {
    const end = addDaysISO(start, days);
    return enrich(active(user).filter((r) => r.checkInDate < end && r.checkOutDate > start));
  },

  forGuest: (user: User, guestId: string): ReservationView[] =>
    enrich(visible(user).filter((r) => r.guestId === guestId)).sort((a, b) =>
      b.checkInDate.localeCompare(a.checkInDate),
    ),

  /**
   * Check a guest in. A Not Cleared guest is refused with `not_cleared` unless the
   * caller passes `override: true`, in which case the override is written to the audit log.
   */
  checkIn(user: User, id: string, opts: { override?: boolean } = {}): ServiceResult<ReservationView> {
    const view = this.get(user, id);
    if (!view) return { ok: false, reason: "not_found" };
    if (view.status !== "upcoming") return { ok: false, reason: "invalid_state" };
    const notCleared = view.guest.clearanceStatus === "not_cleared";
    if (notCleared && !opts.override) return { ok: false, reason: "not_cleared" };

    const db = getDb();
    const row = db.reservations.find((r) => r.id === id);
    if (!row) return { ok: false, reason: "not_found" };
    row.status = "checked_in";
    row.turnaroundStatus = "occupied";
    view.unit.status = "occupied";
    view.guest.totalStays += 1;
    auditService.record(
      user,
      notCleared ? "checkin_override_not_cleared" : "check_in",
      "reservation",
      id,
      notCleared
        ? `Checked in ${view.guest.fullName} to ${view.unit.name} while Not Cleared (documents unverified).`
        : `Checked in ${view.guest.fullName} to ${view.unit.name}.`,
    );
    commit();
    return { ok: true, data: { ...view, ...row } };
  },

  checkOut(user: User, id: string): ServiceResult<ReservationView> {
    const view = this.get(user, id);
    if (!view) return { ok: false, reason: "not_found" };
    if (view.status !== "checked_in") return { ok: false, reason: "invalid_state" };
    const row = getDb().reservations.find((r) => r.id === id);
    if (!row) return { ok: false, reason: "not_found" };
    row.status = "checked_out";
    row.turnaroundStatus = "needs_cleaning";
    view.unit.status = "cleaning";
    auditService.record(user, "check_out", "reservation", id, `Checked out ${view.guest.fullName} from ${view.unit.name}.`);
    commit();
    return { ok: true, data: { ...view, ...row } };
  },
};
