const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
// Pure order contracts are shared with the preview, without importing its UI or dependencies.
config.watchFolders = [...config.watchFolders, path.resolve(__dirname, "../shared")];
// Files in ../shared resolve packages (e.g. Babel helpers) from the app's own node_modules.
config.resolver.nodeModulesPaths = [path.resolve(__dirname, "node_modules")];
module.exports = config;