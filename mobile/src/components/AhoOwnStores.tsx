import { StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@/components/Icon";
import { PressableScale } from "@/components/PressableScale";
import { ACCENT, BRAND } from "@/lib/theme";
import { elevation, radii, space, typeScale } from "@/lib/design-tokens";
import { dirIcon } from "@/lib/direction";
import { CAIRO } from "@/lib/typography";
import type { Store } from "@/lib/types";
import { isAhoKiosk, isAhoMart } from "../../../shared/kiosk-catalogue";

/**
 * AHO's own two stores as two cards above the section row, clear of the blue
 * header: أهوه مارت (hypermarket shopping) and أهوه كشك (quick kiosk items). Each zone has one of each on the
 * server; a tile opens the one in the customer's zone, or shows "قريبًا"
 * when that zone does not have it yet.
 */
const TILES = [
  { id: "mart", name: "أهوه مارت", hint: "سوبر ماركت", icon: "cart-variant", color: BRAND, match: isAhoMart },
  { id: "kiosk", name: "أهوه كشك", hint: "طلبات سريعة", icon: "storefront-outline", color: ACCENT, match: isAhoKiosk },
] as const;

export function pickAhoStore(stores: readonly Store[], kind: "mart" | "kiosk"): Store | undefined {
  const match = kind === "mart" ? isAhoMart : isAhoKiosk;
  // `stores` comes ordered (open first, then nearest), so the first match is the customer's zone store.
  return stores.find((s) => match(s));
}

export function AhoOwnStores({ stores, onOpen }: { stores: readonly Store[]; onOpen: (store: Store) => void }) {
  return (
    <View style={styles.row}>
      {TILES.map((tile) => {
        const store = pickAhoStore(stores, tile.id);
        const ready = !!store;
        return (
          <PressableScale
            key={tile.id}
            accessibilityRole="button"
            accessibilityLabel={ready ? tile.name : `${tile.name} قريبًا`}
            accessibilityState={{ disabled: !ready }}
            disabled={!ready}
            onPress={() => store && onOpen(store)}
            style={[styles.card, { backgroundColor: tile.color }]}
          >
            {/* Soft decorative circle for depth; never covers the text. */}
            <View style={styles.glow} />
            <View style={styles.top}>
              <View style={styles.iconWrap}>
                <MaterialCommunityIcons name={tile.icon} size={26} color={tile.color} />
              </View>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>AHO</Text>
              </View>
            </View>
            <Text numberOfLines={1} style={styles.title}>{tile.name}</Text>
            <View style={styles.bottom}>
              {ready ? (
                <>
                  <Text numberOfLines={1} style={styles.hint}>{tile.hint}</Text>
                  <MaterialCommunityIcons name={dirIcon("chevron-left")} size={18} color="#FFFFFF" />
                </>
              ) : (
                <View style={styles.soon}>
                  <Text style={[styles.soonText, { color: tile.color }]}>قريبًا</Text>
                </View>
              )}
            </View>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: space.md, paddingHorizontal: space.screen, paddingTop: space.lg, paddingBottom: space.md },
  card: { flex: 1, minHeight: 112, borderRadius: radii.card, padding: space.md, overflow: "hidden", justifyContent: "space-between", ...elevation.card },
  glow: { position: "absolute", width: 120, height: 120, borderRadius: 60, backgroundColor: "rgba(255,255,255,0.12)", top: -40, end: -36 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  iconWrap: { width: 44, height: 44, borderRadius: 22, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  badge: { borderRadius: 999, borderWidth: 1, borderColor: "rgba(255,255,255,0.7)", paddingHorizontal: 8, paddingVertical: 1 },
  badgeText: { fontFamily: CAIRO.heavy, fontSize: 10, lineHeight: 14, color: "#FFFFFF", letterSpacing: 0.5 },
  title: { ...typeScale.storeName, fontFamily: CAIRO.bold, color: "#FFFFFF", textAlign: "left", marginTop: space.sm },
  bottom: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 22 },
  hint: { flex: 1, fontFamily: CAIRO.regular, fontSize: 12, lineHeight: 18, color: "rgba(255,255,255,0.9)", textAlign: "left" },
  soon: { backgroundColor: "#FFFFFF", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 1 },
  soonText: { fontFamily: CAIRO.bold, fontSize: 11, lineHeight: 18 },
});
