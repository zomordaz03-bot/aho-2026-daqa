const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
// Pure order contracts are shared with the preview, without importing its UI or dependencies.
config.watchFolders = [...config.watchFolders, path.resolve(__dirname, "../shared")];
module.exports = config;