import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@/components/Icon";
import { liveOrderLabel, orderStore } from "@/lib/home-strips";
import { LIVE_STRIP_GAP, LIVE_STRIP_HEIGHT, useLiveOrders } from "@/lib/live-strip";
import { arabicDigits } from "@/lib/format";
import { ACCENT, ACCENT_ON } from "@/lib/brand-colors";
import { elevation, iconSize, radii, space, typeScale } from "@/lib/design-tokens";
import { dirIcon } from "@/lib/direction";

/** "طلب شغال دلوقتي" pinned just above the floating tab bar on every tab screen. */
export function LiveOrderStrip() {
  const orders = useLiveOrders();
  const router = useRouter();
  const c = useTheme().colors;
  const order = orders[0];
  if (!order) return null;
  const { text, icon, eta } = liveOrderLabel(order);
  const store = orderStore(order).name;
  return (
    <Pressable
      onPress={() => router.push(`/order/${order._id}`)}
      accessibilityRole="button"
      accessibilityLabel={`طلب شغال دلوقتي: ${text}`}
      style={[styles.strip, { backgroundColor: c.primary }]}
    >
      <MaterialCommunityIcons name={icon as never} size={iconSize.nav} color={c.onPrimary} />
      <View style={styles.body}>
        <Text numberOfLines={1} style={[styles.title, { color: c.onPrimary }]}>{text}</Text>
        <Text numberOfLines={1} style={[styles.sub, { color: c.onPrimary }]}>
          {eta ? `${store ? `${store} · ` : ""}خلال ${arabicDigits(eta)} د` : store || "طلب شغال دلوقتي"}
        </Text>
      </View>
      {orders.length > 1 && (
        <View style={styles.more}><Text style={styles.moreText}>{`+${arabicDigits(orders.length - 1)}`}</Text></View>
      )}
      <MaterialCommunityIcons name={dirIcon("chevron-left")} size={iconSize.nav} color={c.onPrimary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  strip: { alignSelf: "center", width: "100%", maxWidth: 448, height: LIVE_STRIP_HEIGHT, marginBottom: LIVE_STRIP_GAP, borderRadius: radii.card, paddingHorizontal: space.md, flexDirection: "row", alignItems: "center", gap: space.sm, ...elevation.floating },
  body: { flex: 1 },
  title: { ...typeScale.body, fontFamily: typeScale.storeName.fontFamily },
  sub: { ...typeScale.caption, opacity: 0.85 },
  more: { minWidth: 28, height: 22, borderRadius: radii.badge, backgroundColor: ACCENT, alignItems: "center", justifyContent: "center", paddingHorizontal: space.xs },
  moreText: { ...typeScale.caption, color: ACCENT_ON, fontWeight: "700" },
});
