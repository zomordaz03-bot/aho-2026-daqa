import { Platform, Text, TextInput } from "react-native";

/**
 * Some Android phones (Samsung/Xiaomi/Oppo system fonts) mis-measure bold
 * Arabic text next to emoji with the default "highQuality" line breaker, so
 * short labels render clipped or completely empty. The "simple" breaker
 * measures them correctly. Applied once, app-wide, before any screen renders.
 */
export function installAndroidTextFix() {
  if (Platform.OS !== "android") return;
  for (const C of [Text, TextInput] as unknown as { defaultProps?: Record<string, unknown> }[]) {
    C.defaultProps = { ...(C.defaultProps ?? {}), textBreakStrategy: "simple" };
  }
}
