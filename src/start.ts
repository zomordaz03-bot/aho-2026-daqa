import { createStart, createMiddleware } from "@tanstack/react-start";

import { renderErrorPage } from "./lib/error-page";
import { apiErrorResponse } from "./lib/request-error-response";
import { gateDecision, renderGatePage } from "./lib/web-gate";
import { attachSupabaseAuth } from "@/integrations/supabase/auth-attacher";

const errorMiddleware = createMiddleware().server(async ({ next, request }) => {
  try {
    return await next();
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error(error);
    const apiResponse = apiErrorResponse(request, error);
    if (apiResponse) return apiResponse;
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

const webGateMiddleware = createMiddleware().server(async ({ next, request }) => {
  const url = new URL(request.url);
  const decision = gateDecision(url);
  if (decision === "pass") return next();
  return new Response(renderGatePage(decision, url), {
    status: 200,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });
});

export const startInstance = createStart(() => ({
  functionMiddleware: [attachSupabaseAuth],
  requestMiddleware: [webGateMiddleware, errorMiddleware],
}));
