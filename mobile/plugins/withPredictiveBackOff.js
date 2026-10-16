/**
 * Disables Android's predictive back gesture (enableOnBackInvokedCallback).
 *
 * With predictive back ON (the default from targetSdk 34+), the system back
 * gesture bypasses React Native's BackHandler on React Navigation 6 and
 * finishes the activity directly — so "back" from any pushed screen closed
 * the whole app instead of returning to the previous screen.
 */
const { withAndroidManifest } = require("expo/config-plugins");

module.exports = function withPredictiveBackOff(config) {
  return withAndroidManifest(config, (cfg) => {
    const app = cfg.modResults.manifest.application?.[0];
    if (app) {
      app.$ = app.$ || {};
      app.$["android:enableOnBackInvokedCallback"] = "false";
    }
    return cfg;
  });
};
