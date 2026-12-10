const { withAndroidManifest, withAppDelegate, withMainApplication } = require("expo/config-plugins");

// Set React Native's persisted direction before its host reads locale settings.
function forceStartupDirection(contents, language) {
  if (contents.includes("// AHO fixed layout direction")) return contents;
  const kotlin = language === "kt";
  const terminator = kotlin ? "" : ";";
  const setup = `// AHO fixed layout direction\n    com.facebook.react.modules.i18nmanager.I18nUtil.getInstance().allowRTL(this, true)${terminator}\n    com.facebook.react.modules.i18nmanager.I18nUtil.getInstance().forceRTL(this, true)${terminator}\n    `;
  if (!contents.includes("super.onCreate()")) throw new Error("Missing MainApplication onCreate");
  return contents.replace("super.onCreate()", `${setup}super.onCreate()`);
}

// iOS has no persisted direction until JS calls forceRTL, so a fresh install's first session was LTR.
// Set it in the AppDelegate before React Native creates its host, like Android does above.
function forceIosStartupDirection(contents, language) {
  if (contents.includes("// AHO fixed layout direction")) return contents;
  if (language === "swift") {
    const anchor = "return super.application(";
    if (!contents.includes(anchor)) throw new Error("Missing AppDelegate didFinishLaunching");
    const setup = "// AHO fixed layout direction\n    RCTI18nUtil.sharedInstance().allowRTL(true)\n    RCTI18nUtil.sharedInstance().forceRTL(true)\n    ";
    return contents.replace(anchor, `${setup}${anchor}`);
  }
  const anchor = "return [super application:application didFinishLaunchingWithOptions:launchOptions];";
  if (!contents.includes(anchor)) throw new Error("Missing AppDelegate didFinishLaunching");
  const setup = "// AHO fixed layout direction\n  [[RCTI18nUtil sharedInstance] allowRTL:YES];\n  [[RCTI18nUtil sharedInstance] forceRTL:YES];\n\n  ";
  const withImport = contents.includes("#import <React/RCTI18nUtil.h>")
    ? contents
    : contents.replace('#import "AppDelegate.h"\n', '#import "AppDelegate.h"\n\n#import <React/RCTI18nUtil.h>\n');
  return withImport.replace(anchor, `${setup}${anchor}`);
}

module.exports = function withFixedDirection(config) {
  config = withAppDelegate(config, (cfg) => {
    cfg.modResults.contents = forceIosStartupDirection(cfg.modResults.contents, cfg.modResults.language);
    return cfg;
  });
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
module.exports.forceIosStartupDirection = forceIosStartupDirection;