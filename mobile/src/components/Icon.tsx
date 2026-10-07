import { memo } from "react";
import { Platform, Text, type TextProps } from "react-native";
import * as Font from "expo-font";
import glyphMap from "@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/MaterialCommunityIcons.json";

/**
 * Drop-in replacement for `MaterialCommunityIcons` from @expo/vector-icons.
 *
 * The stock component renders an empty box until its font finishes loading at
 * runtime, and on some Android release builds that load never completes — the
 * result is blank buttons. This version prefers the runtime-loaded font when it
 * is ready and otherwise falls back to the copy of the same font that is
 * embedded natively in the app binary (expo-font plugin in app.json), so an
 * icon is always drawn.
 */
type GlyphName = keyof typeof glyphMap;

export type IconProps = Omit<TextProps, "children"> & {
  name: GlyphName | (string & {});
  size?: number;
  color?: string;
};

const NATIVE_FAMILY = Platform.select({ ios: "Material Design Icons", default: "MaterialCommunityIcons" });

function family() {
  try {
    if (Font.isLoaded("material-community")) return "material-community";
  } catch {
    /* fall through to the embedded font */
  }
  return NATIVE_FAMILY;
}

function IconBase({ name, size = 24, color, style, ...rest }: IconProps) {
  const code = (glyphMap as Record<string, number>)[name] ?? (glyphMap as Record<string, number>)["help-circle-outline"];
  return (
    <Text
      {...rest}
      allowFontScaling={false}
      selectable={false}
      style={[
        { fontSize: size, color, fontFamily: family(), fontWeight: "normal", fontStyle: "normal", lineHeight: size + 1 },
        style,
      ]}
    >
      {String.fromCodePoint(code)}
    </Text>
  );
}

export const MaterialCommunityIcons = Object.assign(memo(IconBase), { glyphMap });
export default MaterialCommunityIcons;
