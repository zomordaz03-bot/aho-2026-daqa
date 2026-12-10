const { withAndroidManifest, withAppDelegate, withMainApplication } = require("expo/config-plugins");

const MARKER = "// AHO startup layout direction";
const OLD_MARKER = "// AHO fixed layout direction";
const PREFS = "com.facebook.react.modules.i18nmanager.I18nUtil";
const FORCE_KEY = "RCTI18nUtil_forceRTL";

// Earlier builds forced RTL on every launch, which would undo English (LTR).
function dropOldBlock(contents, anchor) {
  const at = contents.indexOf(OLD_MARKER);
  if (at < 0) return contents;
  const end = contents.indexOf(anchor, at);
  if (end < 0) throw new Error("Cannot replace old layout direction block");
  return contents.slice(0, at) + contents.slice(end);
}

// The app opens in Arabic (RTL) the first time. Afterwards JS persists the
// direction of the chosen language (Arabic RTL, English LTR) and native keeps it.
function forceStartupDirection(contents, language) {
  if (contents.includes(MARKER)) return contents;
  const anchor = "super.onCreate()";
  if (!contents.includes(anchor)) throw new Error("Missing MainApplication onCreate");
  contents = dropOldBlock(contents, anchor);
  const setup = language === "kt"
    ? `${MARKER}\n    if (!getSharedPreferences("${PREFS}", android.content.Context.MODE_PRIVATE).contains("${FORCE_KEY}")) {\n      com.facebook.react.modules.i18nmanager.I18nUtil.getInstance().allowRTL(this, true)\n      com.facebook.react.modules.i18nmanager.I18nUtil.getInstance().forceRTL(this, true)\n    }\n    `
    : `${MARKER}\n    if (!getSharedPreferences("${PREFS}", android.content.Context.MODE_PRIVATE).contains("${FORCE_KEY}")) {\n      com.facebook.react.modules.i18nmanager.I18nUtil.getInstance().allowRTL(this, true);\n      com.facebook.react.modules.i18nmanager.I18nUtil.getInstance().forceRTL(this, true);\n    }\n    `;
  return contents.replace(anchor, `${setup}${anchor}`);
}

// iOS has no persisted direction until JS calls forceRTL, so a fresh install's
// first session was LTR. Seed RTL before React Native starts, only when unset.
function forceIosStartupDirection(contents, language) {
  if (contents.includes(MARKER)) return contents;
  if (language === "swift") {
    const anchor = "return super.application(";
    if (!contents.includes(anchor)) throw new Error("Missing AppDelegate didFinishLaunching");
    contents = dropOldBlock(contents, anchor);
    const setup = `${MARKER}\n    if UserDefaults.standard.object(forKey: "${FORCE_KEY}") == nil {\n      RCTI18nUtil.sharedInstance().allowRTL(true)\n      RCTI18nUtil.sharedInstance().forceRTL(true)\n    }\n    `;
    return contents.replace(anchor, `${setup}${anchor}`);
  }
  const anchor = "return [super application:application didFinishLaunchingWithOptions:launchOptions];";
  if (!contents.includes(anchor)) throw new Error("Missing AppDelegate didFinishLaunching");
  contents = dropOldBlock(contents, anchor);
  const setup = `${MARKER}\n  if ([[NSUserDefaults standardUserDefaults] objectForKey:@"${FORCE_KEY}"] == nil) {\n    [[RCTI18nUtil sharedInstance] allowRTL:YES];\n    [[RCTI18nUtil sharedInstance] forceRTL:YES];\n  }\n\n  `;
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