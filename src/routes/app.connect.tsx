import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

export const Route = createFileRoute("/app/connect")({
  component: lazyRouteComponent(() => import("@/app/ConnectPage")),
});
