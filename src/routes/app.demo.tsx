import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

export const Route = createFileRoute("/app/demo")({
  component: lazyRouteComponent(() => import("@/app/DemoPage")),
});
