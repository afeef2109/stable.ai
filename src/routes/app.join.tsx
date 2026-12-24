import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

export const Route = createFileRoute("/app/join")({
  validateSearch: (s: Record<string, unknown>): { token?: string } => (typeof s.token === "string" && /^[\w-]{20,60}$/.test(s.token) ? { token: s.token } : {}),
  component: lazyRouteComponent(() => import("@/app/JoinPage")),
});
