import { isValidISO } from "./dates";

/** validateSearch for pages with a `?date=yyyy-MM-dd` day picker. Missing or bad values mean "today". */
export const dateSearch = (search: Record<string, unknown>): { date?: string } => {
  const date = search["date"];
  return isValidISO(date) ? { date } : {};
};
