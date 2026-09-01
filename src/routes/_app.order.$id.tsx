import { createFileRoute, redirect } from "@tanstack/react-router";

// Deep links / push notifications point at /order/:id. The web app tracks
// orders inline on /orders, so forward there with the order pre-opened.
export const Route = createFileRoute("/_app/order/$id")({
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/orders", search: { track: params.id } });
  },
});
