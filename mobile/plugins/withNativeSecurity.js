const { withAndroidManifest } = require("expo/config-plugins");

// Override the dependency manifest, not the launcher or protected FCM receivers.
function hardenManifest(manifest) {
  const app = manifest.application?.[0];
  if (!app) throw new Error("Missing Android application manifest");
  manifest.$ = { ...manifest.$, "xmlns:tools": "http://schemas.android.com/tools" };
  const name = "com.canhub.cropper.CropImageActivity";
  app.activity ??= [];
  let crop = app.activity.find((activity) => activity.$?.["android:name"] === name);
  if (!crop) {
    crop = { $: { "android:name": name } };
    app.activity.push(crop);
  }
  const replace = new Set((crop.$["tools:replace"] || "").split(",").filter(Boolean));
  replace.add("android:exported");
  crop.$["android:exported"] = "false";
  crop.$["tools:replace"] = [...replace].join(",");
  return manifest;
}

module.exports = function withNativeSecurity(config) {
  return withAndroidManifest(config, (cfg) => {
    hardenManifest(cfg.modResults.manifest);
    return cfg;
  });
};
module.exports.hardenManifest = hardenManifest;