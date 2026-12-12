import { Link } from "@tanstack/react-router";
import { ShieldCheck, Shield } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { Button } from "./ui/button";
import { CheckoutVerificationDialog } from "./CheckoutVerificationDialog";
import { PROFILE_VERIFICATION_COPY as copy } from "../../shared/checkout-verification";
import { usePhoneVerificationStatus, useProfileVerification } from "../../shared/use-profile-verification";

export function ProfilePhoneVerification({ account, phone }: { account: string; phone: string }) {
  const { status, flow, state, begin } = useProfileVerification(api, account, phone, () => toast.success(copy.success));
  const Icon = state === "verified" ? ShieldCheck : Shield;
  return <section className="mx-5 mt-4 space-y-3 rounded-2xl border border-border bg-card p-4" aria-label={copy.title}>
    <h2 className="flex items-center gap-2 font-bold"><Icon className="h-5 w-5 shrink-0 text-brand" />{state === "verified" ? copy.verified : copy.title}</h2>
    {state !== "verified" && <>
      <p className="text-sm leading-6 text-muted-foreground">{copy.description}</p>
      {state === "required" && <p className="text-sm font-semibold">{copy.required}</p>}
      {status.isPending && <p className="text-sm text-muted-foreground" role="status">{copy.loading}</p>}
      {status.isError && <p className="text-sm text-destructive" role="alert">{copy.retry}</p>}
      <Button onClick={begin}>{copy.action}</Button>
    </>}
    <CheckoutVerificationDialog flow={flow} context="profile" />
  </section>;
}

export function PhoneVerificationHint() {
  const { data: me } = useMe();
  const { state } = usePhoneVerificationStatus(api, me?._id || me?.id || "", me?.phone || "");
  if (state !== "required") return null;
  return <aside className="mx-5 my-5 space-y-3 rounded-2xl border border-border bg-card p-4">
    <p className="text-sm leading-6">{copy.hint}</p>
    <Button variant="outline" asChild><Link to="/profile">{copy.action}</Link></Button>
  </aside>;
}