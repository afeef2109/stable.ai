import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

export const Route = createFileRoute("/app/providers")({
  component: lazyRouteComponent(() => import("@/app/ProvidersPage")),
});
