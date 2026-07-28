import type { ExpoConfig } from "expo/config";

import base from "./app.json";

/**
 * Runtime configuration for the AHO client shell.
 *
 * Environment-specific values (web origin, EAS project id) are injected from
 * the shell environment so the same source tree builds for staging and
 * production without edits. See .env.example for the supported variables.
 */
const WEB_ORIGIN = process.env.AHO_WEB_URL ?? base.expo.extra.webUrl;
const EAS_PROJECT_ID = process.env.EAS_PROJECT_ID ?? base.expo.extra.eas.projectId;

const config: ExpoConfig = {
  ...(base.expo as unknown as ExpoConfig),
  extra: {
    ...base.expo.extra,
    webUrl: WEB_ORIGIN,
    eas: { projectId: EAS_PROJECT_ID },
  },
};

export default config;
