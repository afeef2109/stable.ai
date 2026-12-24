import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";
import type { Find, Verdict } from "@/app/api";
import { readDate } from "@/app/period";

const VERDICTS = ["passed", "corrected", "unverified", "blocked"];
const one = <T extends string>(v: unknown, list: T[]) => (list.includes(v as T) ? (v as T) : undefined);

export const Route = createFileRoute("/app/history")({
  validateSearch: (s: Record<string, unknown>): Find => ({
    only: VERDICTS.includes(s.only as string) ? (s.only as Verdict) : undefined,
    // A search for digits only arrives as a number.
    q: ["string", "number"].includes(typeof s.q) && String(s.q) ? String(s.q).slice(0, 100) : undefined,
    from: readDate(s.from),
    to: readDate(s.to),
    by: one(s.by, ["oldest", "score"]),
    source: one(s.source, ["api", "dashboard"]),
  }),
  component: lazyRouteComponent(() => import("@/app/HistoryPage")),
});
