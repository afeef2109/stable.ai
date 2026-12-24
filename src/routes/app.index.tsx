import { createFileRoute, lazyRouteComponent, redirect } from "@tanstack/react-router";
import { PERIODS, readDate, type Period } from "@/app/period";

export const Route = createFileRoute("/app/")({
  validateSearch: (s: Record<string, unknown>): { check?: string; period?: Period; from?: string; to?: string } => ({
    check: typeof s.check === "string" && /^[0-9a-f-]{36}$/i.test(s.check) ? s.check : undefined,
    period: PERIODS.some((p) => p.id === s.period) ? (s.period as Period) : undefined,
    from: readDate(s.from),
    to: readDate(s.to),
  }),
  // Emails link to a check here.
  beforeLoad: ({ search }) => {
    if (search.check) throw redirect({ to: "/app/check", search: { check: search.check } });
  },
  component: lazyRouteComponent(() => import("@/app/DashboardPage")),
});
