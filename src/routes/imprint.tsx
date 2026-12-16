import { createFileRoute, redirect } from "@tanstack/react-router";

// Retain old bookmarks without serving the retired personal legal notice.
export const Route = createFileRoute("/imprint")({
  beforeLoad: () => {
    throw redirect({ to: "/support", statusCode: 301 });
  },
});
