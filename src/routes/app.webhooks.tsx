import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

export const Route = createFileRoute("/app/webhooks")({
  component: lazyRouteComponent(() => import("@/app/WebhooksPage")),
});
