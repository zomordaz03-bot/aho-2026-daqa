import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CHECKOUT_VERIFICATION, phoneVerificationState, type PhoneVerificationStatus, type VerificationApi } from "./checkout-verification";
import { useCheckoutVerification } from "./use-checkout-verification";

export function usePhoneVerificationStatus(api: VerificationApi, account: string, phone: string) {
  const queryKey = ["phone-verification", account, phone];
  const status = useQuery({
    queryKey,
    enabled: !!account,
    queryFn: ({ signal }) => api<PhoneVerificationStatus>(CHECKOUT_VERIFICATION.status, { signal }),
    staleTime: 0,
    retry: false,
  });
  return { status, queryKey, state: status.isError ? "unknown" : phoneVerificationState(status.data) };
}

export function useProfileVerification(api: VerificationApi, account: string, phone: string, onVerified: () => void) {
  const client = useQueryClient();
  const { status, queryKey, state } = usePhoneVerificationStatus(api, account, phone);
  const flow = useCheckoutVerification(api, () => {
    void client.cancelQueries({ queryKey });
    // The successful verify response is explicit server evidence; never persist it to disk.
    client.setQueryData<PhoneVerificationStatus>(queryKey, { required: false, verified: true });
    void client.invalidateQueries({ queryKey: ["me"] });
    onVerified();
  });
  return { status, flow, state, begin: () => flow.begin(phone) };
}