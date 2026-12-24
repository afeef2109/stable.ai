import { createFileRoute } from "@tanstack/react-router";

// AppLayout shows the sign-in screen here, or the dashboard to someone already signed in.
export const Route = createFileRoute("/app/sign-in")({ component: () => null });
