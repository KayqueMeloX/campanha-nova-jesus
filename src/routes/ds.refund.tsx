import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/ds/refund")({
  beforeLoad: () => {
    throw redirect({ to: "/refund" });
  },
});
