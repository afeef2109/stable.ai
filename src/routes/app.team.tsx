import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

export const Route = createFileRoute("/app/team")({
  component: lazyRouteComponent(() => import("@/app/TeamPage")),
});
