// Explicitly opt out even when a development binary is used for testing.
export const WEBVIEW_SECURITY = {
  webviewDebuggingEnabled: false,
  allowFileAccess: false,
  allowUniversalAccessFromFileURLs: false,
  mixedContentMode: "never",
} as const;