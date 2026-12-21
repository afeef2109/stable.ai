import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

export const Route = createFileRoute("/app/automations")({
  component: lazyRouteComponent(() => import("@/app/AutomationsPage")),
});
