import { usePathname, useRouter } from "expo-router";
import { IconButton, useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@/components/Icon";
import { usePrefs } from "@/lib/prefs";
import { cart } from "@/lib/cart";
import { goBackSafely } from "@/lib/back-navigation";
import { dirIcon } from "@/lib/direction";

export function BackButton({ color, onPress }: { color?: string; onPress?: () => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const { colors } = useTheme();
  const { t } = usePrefs();
  return <IconButton
    icon={({ size, color: iconColor }) => <MaterialCommunityIcons name={dirIcon("arrow-right")} size={size} color={iconColor} />}
    iconColor={color ?? colors.onSurface}
    size={24}
    accessibilityLabel={t("رجوع", "Back")}
    onPress={onPress ?? (() => goBackSafely(router, pathname, cart.get().storeId))}
  />;
}