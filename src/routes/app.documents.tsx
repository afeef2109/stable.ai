import { createFileRoute, lazyRouteComponent } from "@tanstack/react-router";

export const Route = createFileRoute("/app/documents")({
  component: lazyRouteComponent(() => import("@/app/DocumentsPage")),
});
