import { View } from "react-native";
import { useRouter } from "expo-router";
import { useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import type { MaterialCommunityIcons } from "@expo/vector-icons";
import { EmptyState } from "./States";

/** Shown to a visitor (guest) on screens that need an account; login brings them back here. */
export function GuestGate({ title, body, icon = "account-lock-outline", redirect }: {
  title: string;
  body: string;
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
  redirect: string;
}) {
  const router = useRouter();
  const theme = useTheme();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={["top", "bottom"]}>
      <View style={{ flex: 1, justifyContent: "center" }}>
        <EmptyState
          icon={icon}
          title={title}
          body={body}
          actionLabel="سجّل دخول أو اعمل حساب"
          onAction={() => router.push({ pathname: "/(auth)/login", params: { redirect } } as never)}
        />
      </View>
    </SafeAreaView>
  );
}
