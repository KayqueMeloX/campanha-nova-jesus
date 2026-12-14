import { Outlet, createFileRoute } from "@tanstack/react-router";

/**
 * Parent of /ds and the existing /ds/* pages.
 * The outlet renders each child as it is, so the quiz and upsell pages stay unchanged.
 */
export const Route = createFileRoute("/ds")({
  component: DsLayout,
});

function DsLayout() {
  return <Outlet />;
}
