import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

export const Route = createFileRoute("/app/usage")({
  component: lazyRouteComponent(() => import("@/app/UsagePage")),
});
