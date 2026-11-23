/** Best-effort telemetry redaction; never send request bodies or account objects. */
export function privateText(value: string): string {
  return value
    .replace(/Bearer\s+[^\s"'<>]+/gi, "Bearer [redacted]")
    .replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, "[redacted]")
    .replace(/([?&](?:token|access_token|refresh_token|code|ticket|password)=)[^&\s]+/gi, "$1[redacted]")
    .replace(/((?:password|refreshToken|accessToken|otp)\s*[=:]\s*)[^\s,;]+/gi, "$1[redacted]")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email]")
    .replace(/\b(?:\+?20)?01\d{9}\b/g, "[phone]")
    .replace(/\/(?:order|receipt|store|product)\/[^/?\s]+/g, "/[resource]/[id]");
}