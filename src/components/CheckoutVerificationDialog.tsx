import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogFooter } from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { VERIFICATION_COPY as copy, PROFILE_VERIFICATION_COPY as profileCopy } from "../../shared/checkout-verification";
import type { CheckoutVerificationFlow } from "../../shared/use-checkout-verification";

export function CheckoutVerificationDialog({ flow, context = "checkout" }: { flow: CheckoutVerificationFlow; context?: "checkout" | "profile" }) {
  return <Dialog open={flow.open} onOpenChange={open => { if (!open) flow.close(); }}>
    <DialogContent>
      <DialogTitle>{context === "profile" ? profileCopy.title : copy.title}</DialogTitle>
      <DialogDescription>{context === "profile" ? profileCopy.description : copy.description}</DialogDescription>
      <label className="grid gap-2">{copy.phone}<Input aria-label={copy.phone} type="tel" dir="ltr" autoComplete="tel" value={flow.phone} onChange={e => flow.setPhone(e.target.value)} disabled={flow.busy || !!flow.challenge} /></label>
      {!!flow.challenge && <>
        <p className="text-sm text-muted-foreground" role="status">{copy.sent}</p>
        <label className="grid gap-2">{copy.code}<Input aria-label={copy.code} dir="ltr" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={flow.code} onChange={e => flow.setCode(e.target.value)} autoFocus disabled={flow.busy} /></label>
        <Button variant="outline" onClick={flow.edit} disabled={flow.busy}>{copy.edit}</Button>
      </>}
      {!!flow.error && <p className="text-destructive" role="alert">{flow.error}</p>}
      {flow.remaining > 0 && <p className="text-muted-foreground text-sm" role="status">{copy.waiting} · {flow.remaining.toLocaleString("ar-EG")}</p>}
      <DialogFooter>
        <Button variant="outline" onClick={flow.close}>{context === "profile" ? profileCopy.cancel : copy.cancel}</Button>
        <Button onClick={flow.challenge ? flow.verify : flow.send} disabled={flow.busy || (!flow.challenge && flow.remaining > 0)}>{flow.challenge ? copy.confirm : copy.send}</Button>
        {!!flow.challenge && <Button variant="outline" onClick={flow.send} disabled={flow.busy || flow.remaining > 0}>{copy.resend}</Button>}
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
