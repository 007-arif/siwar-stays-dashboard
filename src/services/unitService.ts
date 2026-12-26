import type { ServiceResult, Unit, User } from "@/types";
import { canAccessUnit, isSuperAdmin, scopeByRole } from "./access";
import { auditService } from "./auditService";
import { commit, getDb } from "./mockDb";

export type UnitPatch = Partial<Pick<Unit, "capacity" | "bedrooms" | "baseRateEGP" | "status">>;
export type NewUnit = Pick<Unit, "building" | "room" | "floor" | "area" | "capacity" | "bedrooms" | "baseRateEGP" | "areaManagerId">;

const managerName = (id: string | null): string =>
  getDb().users.find((u) => u.id === id)?.name ?? "Unassigned";

export const unitService = {
  list: (user: User): Unit[] =>
    [...scopeByRole(user, getDb().units)].sort((a, b) =>
      a.building === b.building ? a.floor - b.floor : a.building.localeCompare(b.building),
    ),

  get: (user: User, id: string): Unit | undefined =>
    scopeByRole(user, getDb().units).find((u) => u.id === id),

  /** Capacity, rate and status: HQ or the unit's own Area Manager. */
  update(user: User, id: string, patch: UnitPatch): ServiceResult<Unit> {
    if (!canAccessUnit(user, id)) return { ok: false, reason: "forbidden" };
    const unit = getDb().units.find((u) => u.id === id);
    if (!unit) return { ok: false, reason: "not_found" };
    Object.assign(unit, patch);
    auditService.record(user, "unit_updated", "unit", id, `${unit.name} details updated.`);
    commit();
    return { ok: true, data: unit };
  },

  /** Only HQ assigns units to Area Managers. Every reassignment is audited. */
  assignManager(user: User, id: string, areaManagerId: string | null): ServiceResult<Unit> {
    if (!isSuperAdmin(user)) return { ok: false, reason: "forbidden" };
    const db = getDb();
    const unit = db.units.find((u) => u.id === id);
    if (!unit) return { ok: false, reason: "not_found" };
    if (areaManagerId !== null && !db.users.some((u) => u.id === areaManagerId && u.role === "area_manager")) {
      return { ok: false, reason: "invalid_state" };
    }
    if (unit.areaManagerId === areaManagerId) return { ok: true, data: unit };
    const from = managerName(unit.areaManagerId);
    unit.areaManagerId = areaManagerId;
    auditService.record(user, "unit_reassigned", "unit", id, `${unit.name} reassigned from ${from} to ${managerName(areaManagerId)}.`);
    commit();
    return { ok: true, data: unit };
  },

  create(user: User, input: NewUnit): ServiceResult<Unit> {
    if (!isSuperAdmin(user)) return { ok: false, reason: "forbidden" };
    const db = getDb();
    const id = `u-${input.room.toLowerCase().replace(/[^a-z0-9]+/g, "")}-${db.units.length + 1}`;
    const label = db.units.find((u) => u.building === input.building)?.name.replace(/\s\S+$/, "") ?? input.building;
    const unit: Unit = { ...input, id, name: `${label} ${input.room}`, status: "available" };
    db.units.push(unit);
    auditService.record(user, "unit_created", "unit", id, `${unit.name} created and assigned to ${managerName(unit.areaManagerId)}.`);
    commit();
    return { ok: true, data: unit };
  },
};
