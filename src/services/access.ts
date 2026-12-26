import type { Unit, User } from "@/types";
import { getDb } from "./mockDb";

/** Housekeeping / field staff only use the future Mobile Ops App. */
export const canUseWebDashboard = (user: User): boolean => user.role !== "housekeeper";
export const isSuperAdmin = (user: User): boolean => user.role === "super_admin";

/** Ids of the units this user may see. `null` means "all units". */
function visibleUnitIds(user: User, units: Unit[]): Set<string> | null {
  if (user.role === "super_admin") return null;
  if (user.role === "area_manager") {
    return new Set(units.filter((u) => u.areaManagerId === user.id).map((u) => u.id));
  }
  return new Set();
}

type Scoped = { areaManagerId: string | null } | { unitId: string };

/**
 * Row-level filter enforcing `area_manager_id` isolation.
 * Works on units (rows carrying `areaManagerId`) and on anything that points at a
 * unit (`unitId`: reservations, tickets, tasks). Every service read goes through it.
 */
export function scopeByRole<T extends Scoped>(user: User, data: T[], units: Unit[] = getDb().units): T[] {
  if (user.role === "super_admin") return data;
  if (user.role !== "area_manager") return [];
  const ids = visibleUnitIds(user, units) ?? new Set<string>();
  return data.filter((row) =>
    "areaManagerId" in row ? row.areaManagerId === user.id : ids.has(row.unitId),
  );
}

export function canAccessUnit(user: User, unitId: string, units: Unit[] = getDb().units): boolean {
  const ids = visibleUnitIds(user, units);
  return ids === null || ids.has(unitId);
}
