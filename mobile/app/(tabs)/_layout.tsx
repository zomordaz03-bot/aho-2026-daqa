import { Tabs } from "expo-router";
import type { ComponentProps } from "react";
import { StyleSheet, View } from "react-native";
import { MaterialCommunityIcons } from "@/components/Icon";
import { Badge, Text, TouchableRipple, useTheme } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { totalCount, useAllBaskets } from "@/lib/cart";
import { usePrefs } from "@/lib/prefs";
import { NAV_COLORS, ACCENT, ACCENT_ON } from "@/lib/brand-colors";

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>["tabBar"]>>[0];
const visibleTabs = ["home", "basket", "wallet", "profile"];

function FloatingTabBar({ state, descriptors, navigation }: TabBarProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.footer, { backgroundColor: theme.colors.background, paddingBottom: Math.max(insets.bottom, 12) }]}>
      <View style={styles.bar}>
        {visibleTabs.map((name) => {
          const route = state.routes.find((item) => item.name === name);
          if (!route) return null;
          const descriptor = descriptors[route.key];
          if (!descriptor) return null;
          const { options } = descriptor;
          const focused = state.routes[state.index]?.key === route.key;
          const color = focused ? NAV_COLORS.onActive : NAV_COLORS.muted;
          return (
            <TouchableRipple
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={options.title ?? route.name}
              borderless
              style={[styles.tab, focused && styles.active]}
              onPress={() => {
                const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) navigation.navigate(route.name, route.params);
              }}
              onLongPress={() => navigation.emit({ type: "tabLongPress", target: route.key })}
            >
              <View style={styles.content}>
                <View>
                  {options.tabBarIcon?.({ focused, color, size: 27 })}
                  {options.tabBarBadge != null && <Badge style={styles.badge}>{options.tabBarBadge}</Badge>}
                </View>
                <Text numberOfLines={1} style={[styles.label, { color }]}>{options.title ?? route.name}</Text>
              </View>
            </TouchableRipple>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: { paddingHorizontal: 16, paddingTop: 8 },
  bar: { flexDirection: "row-reverse", justifyContent: "space-between", alignSelf: "center", width: "100%", maxWidth: 448, height: 84, borderRadius: 999, padding: 6, flexShrink: 0, backgroundColor: NAV_COLORS.surface, borderWidth: 1, borderColor: NAV_COLORS.outline, shadowColor: NAV_COLORS.shadow, shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 6 },
  tab: { flex: 1, maxWidth: 84, height: 70, borderRadius: 999, overflow: "hidden", marginHorizontal: 2 },
  active: { backgroundColor: NAV_COLORS.active },
  content: { flex: 1, alignItems: "center", justifyContent: "center", gap: 4 },
  label: { fontSize: 11, fontWeight: "700", lineHeight: 18, textAlign: "center" },
  badge: { position: "absolute", top: -7, right: -10, backgroundColor: ACCENT, color: ACCENT_ON },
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
      <Tabs.Screen name="orders" options={{ href: null }} />
      <Tabs.Screen
        name="basket"
        options={{
          title: t("السلة", "Cart"),
          tabBarBadge: count > 0 ? count : undefined,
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
      <Tabs.Screen name="search" options={{ href: null }} />
    </Tabs>
  );
}
