import { Redirect } from "expo-router";
import { auth } from "@/lib/api";
import { KEYS, storage } from "@/lib/storage";

export default function Index() {
  const onboarded = storage.getBoolean(KEYS.onboarded);
  if (!onboarded) return <Redirect href="/onboarding" />;
  if (!auth.isAuthenticated) return <Redirect href="/(auth)/login" />;
  return <Redirect href="/(tabs)/home" />;
}
