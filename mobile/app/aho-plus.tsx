import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Snackbar, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MaterialCommunityIcons } from "@/components/Icon";
import { useAuthed } from "@/lib/api";
import { formatEGP } from "@/lib/format";
import { ACCENT, BRAND } from "@/lib/theme";
import { PLUS_PRICES, PLUS_TRIAL_DAYS, isPlusActive, plusApi, plusDate, type PlusCycle, type PlusPlan } from "@/lib/plus";

const BENEFITS: Record<PlusPlan, { icon: string; title: string; body: string }[]> = {
  family: [
    { icon: "moped", title: "توصيل مجاني للعائلة كلها", body: "على الطلبات من 100 ج.م فأكثر." },
    { icon: "account-group-outline", title: "شارك المزايا مع 3 أفراد", body: "كل فرد بحسابه ومن غير أي تكلفة إضافية." },
    { icon: "wallet-outline", title: "حدد مصروف لكل فرد", body: "حد شهري مخصص لكل فرد في العيلة." },
    { icon: "ticket-percent-outline", title: "خصومات حصرية", body: "عروض لأعضاء Plus بس طول الشهر." },
    { icon: "headset", title: "دعم أولوية", body: "خدمة عملاء أسرع لطلباتك." },
  ],
  single: [
    { icon: "moped", title: "توصيل مجاني غير محدود", body: "على الطلبات من 150 ج.م فأكثر." },
    { icon: "ticket-percent-outline", title: "خصومات حصرية", body: "كوبونات شهرية لأعضاء AHO Plus." },
    { icon: "gift-outline", title: "كاش باك على المحفظة", body: "جزء من قيمة كل طلب يرجعلك في AHO Pay." },
    { icon: "headset", title: "دعم أولوية", body: "دعم أسرع في أي وقت." },
  ],
};

export default function AhoPlus() {
  const c = useTheme().colors;
  const router = useRouter();
  const qc = useQueryClient();
  const authed = useAuthed();
  const [plan, setPlan] = useState<PlusPlan>("family");
  const [cycle, setCycle] = useState<PlusCycle>("monthly");
  const [toast, setToast] = useState<string | null>(null);
  const sub = useQuery({ queryKey: ["plus"], queryFn: plusApi.get, enabled: authed, retry: false });
  const done = (msg: string) => (data: unknown) => {
    qc.setQueryData(["plus"], data);
    setToast(msg);
  };
  const subscribe = useMutation({ mutationFn: () => plusApi.subscribe(plan, cycle), onSuccess: done("اشتراكك اتفعّل — استمتع بالتجربة المجانية"), onError: (e: Error) => setToast(e.message) });
  const cancel = useMutation({ mutationFn: plusApi.cancel, onSuccess: done("تم إلغاء الاشتراك"), onError: (e: Error) => setToast(e.message) });

  const current = sub.data;
  const active = isPlusActive(current);
  const price = PLUS_PRICES[plan][cycle];
  const unit = cycle === "monthly" ? "شهريًا" : "سنويًا";

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.background }} edges={["top"]}>
      <View style={[styles.header, { backgroundColor: BRAND }]}>
        <Pressable onPress={() => router.back()} hitSlop={12} accessibilityLabel="رجوع">
          <MaterialCommunityIcons name="arrow-right" size={24} color="#fff" />
        </Pressable>
        <Text style={styles.headerTitle}>AHO Plus</Text>
        <View style={{ width: 24 }} />
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }}>
        <View style={[styles.hero, { backgroundColor: BRAND }]}>
          <MaterialCommunityIcons name="crown" size={44} color={ACCENT} />
          <Text style={styles.heroTitle}>توصيل مجاني وخصومات حصرية</Text>
          <Text style={styles.heroSub}>جرّب AHO Plus مجانًا لمدة {PLUS_TRIAL_DAYS} أيام</Text>
        </View>

        {sub.isLoading ? (
          <ActivityIndicator style={{ marginTop: 24 }} color={BRAND} />
        ) : active && current ? (
          <View style={[styles.card, { backgroundColor: c.surface }]}>
            <Text style={[styles.cardTitle, { color: c.onSurface }]}>
              اشتراكك {current.plan === "family" ? "العائلي" : "الفردي"} {current.status === "trialing" ? "(تجربة مجانية)" : "مُفعّل"}
            </Text>
            {current.trialEndsAt ? <Row label="التجربة تنتهي" value={plusDate(current.trialEndsAt)} c={c} /> : null}
            <Row label="التجديد القادم" value={plusDate(current.currentPeriodEnd)} c={c} />
            <Row label="سعر التجديد" value={formatEGP(current.renewalPricePiasters)} c={c} />
            <Pressable onPress={() => cancel.mutate()} disabled={cancel.isPending} style={[styles.outlineBtn, { borderColor: c.error }]}>
              <Text style={{ color: c.error, fontWeight: "800" }}>{cancel.isPending ? "جاري الإلغاء…" : "إلغاء الاشتراك"}</Text>
            </Pressable>
          </View>
        ) : null}

        {!active && (
          <>
            <View style={[styles.segment, { backgroundColor: c.surfaceVariant }]}>
              {(["family", "single"] as PlusPlan[]).map((k) => (
                <Pressable key={k} onPress={() => setPlan(k)} style={[styles.segItem, plan === k && { backgroundColor: BRAND }]}>
                  <Text style={{ fontWeight: "800", color: plan === k ? "#fff" : c.onSurface }}>{k === "family" ? "عائلي" : "فردي"}</Text>
                </Pressable>
              ))}
            </View>
            <View style={[styles.segment, { backgroundColor: c.surfaceVariant }]}>
              {(["monthly", "yearly"] as PlusCycle[]).map((k) => (
                <Pressable key={k} onPress={() => setCycle(k)} style={[styles.segItem, cycle === k && { backgroundColor: c.surface }]}>
                  <Text style={{ fontWeight: "700", color: c.onSurface }}>{k === "monthly" ? "شهري" : "سنوي"}</Text>
                </Pressable>
              ))}
            </View>
            <View style={[styles.card, { backgroundColor: c.surface }]}>
              <Text style={[styles.price, { color: c.onSurface }]}>{price.intro} ج.م <Text style={{ fontSize: 14 }}>{unit}</Text></Text>
              <Text style={{ color: c.onSurfaceVariant, textAlign: "right", marginTop: 4 }}>
                بعد {PLUS_TRIAL_DAYS} أيام مجانًا، وبعدها {price.then} ج.م {unit}
              </Text>
            </View>
          </>
        )}

        <View style={[styles.card, { backgroundColor: c.surface }]}>
          {BENEFITS[active && current ? current.plan : plan].map((b) => (
            <View key={b.title} style={styles.benefit}>
              <View style={styles.benefitIcon}>
                <MaterialCommunityIcons name={b.icon} size={22} color={BRAND} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: "800", color: c.onSurface, textAlign: "right" }}>{b.title}</Text>
                <Text style={{ color: c.onSurfaceVariant, textAlign: "right", marginTop: 2 }}>{b.body}</Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      {!active && !sub.isLoading && (
        <View style={[styles.footer, { backgroundColor: c.surface, borderTopColor: c.outline }]}>
          <Pressable
            onPress={() => (authed ? subscribe.mutate() : router.push({ pathname: "/(auth)/login", params: { redirect: "/aho-plus" } } as never))}
            disabled={subscribe.isPending}
            style={[styles.cta, { opacity: subscribe.isPending ? 0.6 : 1 }]}
          >
            <Text style={styles.ctaText}>
              {subscribe.isPending ? "جاري التفعيل…" : authed ? `ابدأ ${PLUS_TRIAL_DAYS} أيام مجانًا` : "سجّل دخولك للاشتراك"}
            </Text>
          </Pressable>
        </View>
      )}
      <Snackbar visible={!!toast} onDismiss={() => setToast(null)} duration={3000}>{toast}</Snackbar>
    </SafeAreaView>
  );
}

function Row({ label, value, c }: { label: string; value: string; c: { onSurface: string; onSurfaceVariant: string } }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 8 }}>
      <Text style={{ color: c.onSurfaceVariant }}>{label}</Text>
      <Text style={{ color: c.onSurface, fontWeight: "800" }}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 12 },
  headerTitle: { color: "#fff", fontSize: 18, fontWeight: "800" },
  hero: { alignItems: "center", paddingBottom: 28, paddingHorizontal: 20, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  heroTitle: { color: "#fff", fontSize: 22, fontWeight: "900", marginTop: 8, textAlign: "center" },
  heroSub: { color: "#DBEAFE", fontSize: 14, marginTop: 6, textAlign: "center" },
  card: { marginHorizontal: 16, marginTop: 14, borderRadius: 16, padding: 16, elevation: 1 },
  cardTitle: { fontSize: 16, fontWeight: "900", textAlign: "right" },
  segment: { flexDirection: "row", marginHorizontal: 16, marginTop: 14, borderRadius: 12, padding: 4 },
  segItem: { flex: 1, alignItems: "center", paddingVertical: 10, borderRadius: 10 },
  price: { fontSize: 28, fontWeight: "900", textAlign: "right" },
  benefit: { flexDirection: "row", gap: 12, alignItems: "center", paddingVertical: 10 },
  benefitIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: "#DBEAFE", alignItems: "center", justifyContent: "center" },
  outlineBtn: { marginTop: 16, borderWidth: 1.5, borderRadius: 12, paddingVertical: 12, alignItems: "center" },
  footer: { position: "absolute", left: 0, right: 0, bottom: 0, padding: 16, borderTopWidth: StyleSheet.hairlineWidth },
  cta: { backgroundColor: ACCENT, borderRadius: 14, paddingVertical: 15, alignItems: "center" },
  ctaText: { color: "#1F1300", fontSize: 16, fontWeight: "900" },
});
