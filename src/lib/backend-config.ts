/** Single upstream for all customer API bridges after production migration. */
export const PRODUCTION_API_URL = "https://www.aho-eg.com/api";

/** Payment returns always land on the customer bridge, never a caller's Host. */
export const PAYMENT_RETURN_ORIGIN = "https://aho-server.online";