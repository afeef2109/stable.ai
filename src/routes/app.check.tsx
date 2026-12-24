import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

export const Route = createFileRoute("/app/check")({
  // The open check is in the address, so the back button and reloading work.
  validateSearch: (s: Record<string, unknown>): { check?: string } =>
    typeof s.check === "string" && /^[0-9a-f-]{36}$/i.test(s.check) ? { check: s.check } : {},
  component: lazyRouteComponent(() => import("@/app/ChecksPage")),
});
