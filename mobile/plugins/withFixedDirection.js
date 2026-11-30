const { withAndroidManifest, withMainApplication } = require("expo/config-plugins");

// Set React Native's persisted direction before its host reads locale settings.
function forceStartupDirection(contents, language) {
  if (contents.includes("// AHO fixed layout direction")) return contents;
  const kotlin = language === "kt";
  const terminator = kotlin ? "" : ";";
  const setup = `// AHO fixed layout direction\n    com.facebook.react.modules.i18nmanager.I18nUtil.getInstance().allowRTL(this, true)${terminator}\n    com.facebook.react.modules.i18nmanager.I18nUtil.getInstance().forceRTL(this, true)${terminator}\n    `;
  if (!contents.includes("super.onCreate()")) throw new Error("Missing MainApplication onCreate");
  return contents.replace("super.onCreate()", `${setup}super.onCreate()`);
}

module.exports = function withFixedDirection(config) {
  config = withAndroidManifest(config, (cfg) => {
    const app = cfg.modResults.manifest.application?.[0];
    if (!app) throw new Error("Missing Android application manifest");
    app.$["android:supportsRtl"] = "true";
    return cfg;
  });
  return withMainApplication(config, (cfg) => {
    cfg.modResults.contents = forceStartupDirection(cfg.modResults.contents, cfg.modResults.language);
    return cfg;
  });
};
module.exports.forceStartupDirection = forceStartupDirection;