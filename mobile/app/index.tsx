import { Redirect } from "expo-router";
import { auth } from "@/lib/api";

/** The launch cover plays first, then straight in: home when signed in, login otherwise. */
export default function Splash() {
  return <Redirect href={auth.isAuthenticated ? "/(tabs)/home" : "/(auth)/login"} />;
}
