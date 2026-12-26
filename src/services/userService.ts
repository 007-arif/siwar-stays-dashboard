import type { Technician, User } from "@/types";
import { getDb } from "./mockDb";

export const userService = {
  get: (id: string | null): User | undefined => getDb().users.find((u) => u.id === id),
  /** Accounts that can sign in to the web dashboard. */
  webUsers: (): User[] => getDb().users.filter((u) => u.role !== "housekeeper"),
  areaManagers: (): User[] => getDb().users.filter((u) => u.role === "area_manager"),
  /** Field staff reporting to a manager (all of them for a super admin). */
  fieldStaff: (user: User): User[] =>
    getDb().users.filter(
      (u) => u.role === "housekeeper" && (user.role === "super_admin" || u.managerId === user.id),
    ),
  technicians: (): Technician[] => getDb().technicians,
};
