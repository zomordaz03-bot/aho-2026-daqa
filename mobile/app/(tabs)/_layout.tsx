import { Tabs } from "expo-router";
import type { ComponentProps } from "react";
import { I18nManager, Pressable, StyleSheet, View } from "react-native";
import { fixedTabRow } from "@/lib/typography";
import { notifyHomePress } from "@/lib/home-navigation";
import { MaterialCommunityIcons } from "@/components/Icon";
import { Badge, Text, useTheme } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { totalCount, useAllBaskets } from "@/lib/cart";
import { usePrefs } from "@/lib/prefs";
import { ACCENT, ACCENT_ON, BRAND, BRAND_ON } from "@/lib/brand-colors";
import { TAB_BAR_GAP, TAB_BAR_HEIGHT } from "@/lib/tab-bar-space";

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>["tabBar"]>>[0];
// Visual order from the start edge; Home always sits in the exact middle in Arabic and English.
export const visibleTabs = ["profile", "wallet", "home", "basket", "search"];

function FloatingTabBar({ state, descriptors, navigation }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const c = useTheme().colors;
  return (
    // Transparent, absolutely positioned: content scrolls visibly behind the pill.
    <View pointerEvents="box-none" style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 8) + TAB_BAR_GAP, paddingLeft: Math.max(insets.left, 16), paddingRight: Math.max(insets.right, 16) }]}>
      <View style={[styles.bar, { backgroundColor: c.surface, borderColor: c.outlineVariant, flexDirection: fixedTabRow(I18nManager.isRTL) }]}>
        {visibleTabs.map((name) => {
          const route = state.routes.find((item) => item.name === name);
          if (!route) return null;
          const descriptor = descriptors[route.key];
          if (!descriptor) return null;
          const { options } = descriptor;
          const focused = state.routes[state.index]?.key === route.key;
          const isHome = route.name === "home";
          const color = isHome ? BRAND_ON : focused ? BRAND : c.onSurfaceVariant;
          const onPress = () => {
            const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
            if (event.defaultPrevented) return;
            if (isHome) notifyHomePress();
            if (!focused || isHome) navigation.navigate(route.name, route.params);
          };
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={options.title ?? route.name}
              style={styles.tab}
              onPress={onPress}
              onLongPress={() => navigation.emit({ type: "tabLongPress", target: route.key })}
            >
              {isHome ? (
                <View style={[styles.home, { borderColor: c.surface }, focused && styles.homeActive]}>
                  {options.tabBarIcon?.({ focused, color, size: 28 })}
                </View>
              ) : (
                <View style={styles.content}>
                  <View>
                    {options.tabBarIcon?.({ focused, color, size: 24 })}
                    {options.tabBarBadge != null && <Badge size={16} style={styles.badge}>{options.tabBarBadge}</Badge>}
                  </View>
                  <Text numberOfLines={1} style={[styles.label, { color }]}>{options.title ?? route.name}</Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: { position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: "transparent" },
  bar: { alignSelf: "center", width: "100%", maxWidth: 448, height: TAB_BAR_HEIGHT - 8, borderRadius: 999, paddingHorizontal: 6, borderWidth: StyleSheet.hairlineWidth, alignItems: "center", shadowColor: "#000", shadowOpacity: 0.12, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 8 },
  tab: { flex: 1, minWidth: 0, height: "100%", alignItems: "center", justifyContent: "center" },
  content: { alignItems: "center", justifyContent: "center", gap: 2 },
  home: { width: 60, height: 60, borderRadius: 30, marginTop: -22, alignItems: "center", justifyContent: "center", backgroundColor: BRAND, borderWidth: 4, shadowColor: BRAND, shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 10 },
  homeActive: { borderBottomColor: ACCENT },
  label: { maxWidth: "100%", paddingHorizontal: 2, fontSize: 11, fontWeight: "700", lineHeight: 16, textAlign: "center" },
  badge: { position: "absolute", top: -6, right: -10, minWidth: 16, paddingHorizontal: 4, fontSize: 10, fontWeight: "700", backgroundColor: ACCENT, color: ACCENT_ON },
});

export default function TabsLayout() {
  const theme = useTheme();
  const baskets = useAllBaskets();
  const { t } = usePrefs();
  const count = totalCount(baskets);

  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        freezeOnBlur: true,
        sceneStyle: { backgroundColor: theme.colors.background },
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.onSurfaceVariant,
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: t("الرئيسية", "Home"),
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="home-variant" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="basket"
        options={{
          title: t("السلة", "Cart"),
          tabBarBadge: count > 99 ? "99+" : count > 0 ? count : undefined,
          tabBarBadgeStyle: { backgroundColor: theme.colors.secondary, color: theme.colors.onSecondary },
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="shopping-outline" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="wallet"
        options={{
          title: "AHO Pay",
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="wallet-outline" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t("حسابي", "Account"),
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="account-circle-outline" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="search"
        options={{
          title: t("البحث", "Search"),
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="magnify" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen name="orders" options={{ href: null, title: t("طلباتي", "Orders") }} />
    </Tabs>
  );
}
