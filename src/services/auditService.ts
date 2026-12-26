import type { AuditAction, AuditLog, User } from "@/types";
import { getDb, nextId } from "./mockDb";

export const auditService = {
  /** Super admins see everything; area managers see their own actions. */
  list(user: User): AuditLog[] {
    const logs = getDb().auditLogs;
    const visible =
      user.role === "super_admin" ? logs : logs.filter((l) => l.actorId === user.id);
    return [...visible].sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  },
  forEntity(user: User, entityType: AuditLog["entityType"], entityId: string): AuditLog[] {
    return this.list(user).filter((l) => l.entityType === entityType && l.entityId === entityId);
  },
  /** Internal: called by the other services inside the same write. */
  record(
    actor: User,
    action: AuditAction,
    entityType: AuditLog["entityType"],
    entityId: string,
    details: string,
  ): AuditLog {
    const db = getDb();
    const entry: AuditLog = {
      id: nextId("AUD", db.auditLogs),
      actorId: actor.id,
      action,
      entityType,
      entityId,
      details,
      timestamp: new Date().toISOString(),
    };
    db.auditLogs.push(entry);
    return entry;
  },
};
