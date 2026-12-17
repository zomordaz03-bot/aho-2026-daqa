import { Image } from "react-native";

/** Local artwork keeps customer branding available offline. */
export function AhoLogo({ size = 48 }: { size?: number }) {
  return <Image source={require("../../assets/logo-tight.webp")} resizeMode="contain" accessibilityLabel="AHO — All Home Orders" style={{ width: size, height: size, borderRadius: 8 }} />;
}