## Pharmacy images
- Use pharmacy-images for native pharmacy covers and medicine pictures; bundled category photos replace only known demo artwork, missing links or failed requests, so original signed backend photos retain priority and pharmacy screens do not fall back to food.

## Account safety
- Non-secret private storage is account-scoped and cleared on logout/revocation/switch; reset in-memory subscribers and reject late responses so a shared phone never inherits another account's data.
- Store credentials only in expo-secure-store; retire static-key legacy tokens with one upgrade login so distributed APK keys cannot decrypt active sessions.
- Use the canonical orderPaymentRequest for direct/deferred verification and a stable idempotency key; only the server confirms settlement.
- Order streaming uses SSE Authorization headers and polling fallback, never JWT query strings; server tickets are unnecessary for this native header-capable transport.
- Preserve the official API and website bridge as distinct service roles until the upstream implements the bridge contracts; do not blindly point payment/prescription/OTP at nonexistent endpoints.