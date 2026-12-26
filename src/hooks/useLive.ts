import { useMemo, useSyncExternalStore, type DependencyList } from "react";
import { getVersion, subscribe } from "@/services/mockDb";

/**
 * Reads from a data service and re-reads whenever any service writes.
 * Screens call services only through this hook, so a change made on one page
 * (e.g. a guest's clearance) shows up everywhere else at once.
 */
export function useLive<T>(read: () => T, deps: DependencyList): T {
  const version = useSyncExternalStore(subscribe, getVersion, () => 0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(read, [version, ...deps]);
}
