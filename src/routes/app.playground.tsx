import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

export const Route = createFileRoute("/app/playground")({
  component: lazyRouteComponent(() => import("@/app/PlaygroundPage")),
});
