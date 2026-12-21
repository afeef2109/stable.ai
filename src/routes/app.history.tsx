import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";
import type { Verdict } from "@/app/api";

const VERDICTS = ["passed", "corrected", "unverified", "blocked"];

export const Route = createFileRoute("/app/history")({
  validateSearch: (s: Record<string, unknown>): { only?: Verdict; q?: string } => ({
    only: VERDICTS.includes(s.only as string) ? (s.only as Verdict) : undefined,
    // A search for digits only arrives as a number.
    q: ["string", "number"].includes(typeof s.q) && String(s.q) ? String(s.q).slice(0, 100) : undefined,
  }),
  component: lazyRouteComponent(() => import("@/app/HistoryPage")),
});
