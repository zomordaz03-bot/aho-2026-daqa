import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { z } from "zod";

// OTP sign-in is switched off until the SMS provider is live.
// The route stays so old links/bookmarks land on the password login instead of a 404.
const searchSchema = z.object({
  phone: z.string().optional().default(""),
  redirect: z.string().optional(),
});

export const Route = createFileRoute("/verify")({
  head: () => ({
    meta: [
      { title: "تسجيل الدخول — AHO" },
      {
        name: "description",
        content: "الدخول إلى AHO برقم الموبايل وكلمة المرور.",
      },
      { property: "og:title", content: "تسجيل الدخول — AHO" },
      { property: "og:description", content: "الدخول إلى AHO برقم الموبايل وكلمة المرور." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: VerifyRedirect,
  ssr: false,
  validateSearch: (s) => searchSchema.parse(s),
});

function VerifyRedirect() {
  const { redirect } = Route.useSearch();
  const nav = useNavigate();

  useEffect(() => {
    nav({ to: "/login", search: { redirect: redirect || undefined }, replace: true });
  }, [nav, redirect]);

  return null;
}
