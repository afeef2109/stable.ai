import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

export const Route = createFileRoute("/app/notifications")({
  component: lazyRouteComponent(() => import("@/app/NotificationsPage")),
});
