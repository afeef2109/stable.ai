/* The time range above the dashboard. It lives in the address, so it survives a reload. */
export type Period = "today" | "7" | "30" | "90" | "custom";
export const PERIODS: { id: Period; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "7", label: "7 days" },
  { id: "30", label: "30 days" },
  { id: "90", label: "90 days" },
  { id: "custom", label: "Custom" },
];

export const readDate = (v: unknown) => (typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : undefined);
const midnight = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
/** 2026-12-24 where the person is, not in UTC. */
export const dayName = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const fromDay = (s: string) => new Date(`${s}T00:00:00`);

/** First moment and the moment after the last one. A custom range covers at most 90 days. */
export function range(period: Period, from?: string, to?: string) {
  const end = addDays(midnight(), 1);
  if (period === "custom") {
    const last = to ? addDays(fromDay(to), 1) : end;
    const first = from ? fromDay(from) : addDays(last, -7);
    const longest = addDays(last, -90);
    return { from: first < longest ? longest : first < last ? first : addDays(last, -1), to: last };
  }
  return { from: addDays(end, period === "today" ? -1 : -Number(period)), to: end };
}
