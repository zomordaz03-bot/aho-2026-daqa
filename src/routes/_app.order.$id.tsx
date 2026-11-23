import { createFileRoute, redirect } from "@tanstack/react-router";

// Deep links / push notifications point at /order/:id. The web app tracks
// orders inline on /orders, so forward there with the order pre-opened.
export const Route = createFileRoute("/_app/order/$id")({
  head: () => ({ meta: [
    { title: "متابعة طلبك — AHO" },
    { name: "description", content: "متابعة حالة طلبك الخاص في تطبيق AHO." },
    { property: "og:title", content: "متابعة طلبك — AHO" },
    { property: "og:description", content: "متابعة حالة طلبك الخاص في تطبيق AHO." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/orders", search: { track: params.id } });
  },
});
