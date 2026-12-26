import { addDays, differenceInCalendarDays, format, parseISO } from "date-fns";
import type { ISODate } from "@/types";

export const toISO = (d: Date): ISODate => format(d, "yyyy-MM-dd");
export const todayISO = (): ISODate => toISO(new Date());
export const fromISO = (s: ISODate): Date => parseISO(s);
export const addDaysISO = (s: ISODate, n: number): ISODate => toISO(addDays(parseISO(s), n));
/** Whole days from `b` to `a` (positive when `a` is later). */
export const diffDays = (a: ISODate, b: ISODate): number =>
  differenceInCalendarDays(parseISO(a), parseISO(b));
export const isValidISO = (s: unknown): s is ISODate =>
  typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(parseISO(s).getTime());
