import { useState } from "react";
import { BrandAppbar } from "@/components/BrandAppbar";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Appbar, Button, HelperText, TextInput, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@/components/Icon";
import { ACCENT, BRAND, BRAND_CONTAINER } from "@/lib/theme";
import { PARTNER_REQUEST_URL } from "@/lib/connection-config";
import { dirIcon } from "@/lib/direction";

// Native partner sign-up goes to the official backend merchant inbox.
const ENDPOINT = PARTNER_REQUEST_URL;

const TYPES = [
  { value: "market", label: "ماركت / بقالة", icon: "cart-outline" },
  { value: "restaurant", label: "مطعم", icon: "silverware-fork-knife" },
  { value: "pharmacy", label: "صيدلية", icon: "pill" },
  { value: "cafe", label: "كافيه", icon: "coffee-outline" },
  { value: "bakery", label: "مخبز / حلويات", icon: "baguette" },
  { value: "other", label: "نشاط آخر", icon: "storefront-outline" },
] as const;

type Type = (typeof TYPES)[number]["value"];

/** Accepts 01xxxxxxxxx or +20… and returns +20 format; null if invalid. */
function normPhone(v: string): string | null {
  const d = v.replace(/[^\d+]/g, "").replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c)));
  if (/^01\d{9}$/.test(d)) return `+2${d}`;
  if (/^\+?201\d{9}$/.test(d)) return d.startsWith("+") ? d : `+${d}`;
  if (/^\+\d{10,15}$/.test(d)) return d;
  return null;
}

export default function Partner() {
  const c = useTheme().colors;
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [sameWa, setSameWa] = useState(true);
  const [type, setType] = useState<Type | null>(null);
  const [businessName, setBusinessName] = useState("");
  const [city, setCity] = useState("");
  const [notes, setNotes] = useState("");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const p = normPhone(phone);
  const w = sameWa ? p : normPhone(whatsapp);
  const errs = {
    name: name.trim().length < 2 ? "اكتب اسمك" : null,
    phone: !p ? "رقم موبايل غير صحيح (مثال: 01012345678)" : null,
    whatsapp: !w ? "رقم واتساب غير صحيح" : null,
    type: !type ? "اختار نوع النشاط" : null,
  };
  const valid = !Object.values(errs).some(Boolean);
  const back = () => (router.canGoBack() ? router.back() : router.replace("/(tabs)/profile"));

  async function submit() {
    setTouched(true);
    setError(null);
    if (!valid) return;
    setBusy(true);
    try {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: p,
          whatsapp: w,
          businessType: type,
          businessName: businessName.trim() || undefined,
          city: city.trim() || undefined,
          notes: notes.trim() || undefined,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { message?: string };
      if (res.ok || res.status === 429) setDone(true);
      else setError(data.message || "حصلت مشكلة، حاول تاني");
    } catch {
      setError("تعذّر الاتصال بالإنترنت — حاول تاني");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: c.background }]}>
        <View style={styles.okIcon}>
          <MaterialCommunityIcons name="check-decagram" size={56} color="#059669" />
        </View>
        <Text style={[styles.h1, { color: c.onSurface }]}>طلبك وصلنا 🎉</Text>
        <Text style={{ color: c.onSurfaceVariant, textAlign: "center", marginTop: 8, lineHeight: 22 }}>
          شكرًا لاهتمامك بالانضمام لـ AHO. فريقنا هيتواصل معاك على الموبايل أو الواتساب خلال 24 ساعة.
        </Text>
        <Button mode="contained" buttonColor={BRAND} style={{ marginTop: 24, borderRadius: 14 }} contentStyle={{ height: 48, paddingHorizontal: 24 }} onPress={back}>
          رجوع
        </Button>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.background }} edges={["bottom"]}>
      <BrandAppbar>
        <Appbar.Action icon={dirIcon("arrow-right")} accessibilityLabel="رجوع" onPress={back} />
        <Appbar.Content title="انضم كشريك" />
      </BrandAppbar>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <View style={styles.hero}>
            <MaterialCommunityIcons name="handshake-outline" size={34} color="#fff" />
            <Text style={styles.heroTitle}>كبّر بيزنسك مع AHO</Text>
            <Text style={styles.heroText}>سجّل بياناتك وفريقنا هيكلمك يفعّل متجرك ويوصّلك لعملاء أكتر.</Text>
          </View>

          <Text style={[styles.label, { color: c.onSurface }]}>نوع النشاط</Text>
          <View style={styles.grid}>
            {TYPES.map((t) => {
              const on = type === t.value;
              return (
                <Pressable
                  key={t.value}
                  onPress={() => setType(t.value)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  style={[styles.type, { borderColor: on ? BRAND : c.outlineVariant, backgroundColor: on ? "#EFF6FF" : c.surface }]}
                >
                  <MaterialCommunityIcons name={t.icon} size={24} color={on ? BRAND : c.onSurfaceVariant} />
                  <Text numberOfLines={1} style={{ fontSize: 13, fontWeight: "700", color: on ? BRAND : c.onSurface }}>{t.label}</Text>
                </Pressable>
              );
            })}
          </View>
          <HelperText type="error" visible={touched && Boolean(errs.type)}>{errs.type}</HelperText>

          <TextInput mode="outlined" label="الاسم بالكامل" value={name} onChangeText={setName} maxLength={80} error={touched && Boolean(errs.name)} left={<TextInput.Icon icon="account-outline" />} />
          <HelperText type="error" visible={touched && Boolean(errs.name)}>{errs.name}</HelperText>

          <TextInput mode="outlined" label="رقم الموبايل" value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={16} error={touched && Boolean(errs.phone)} left={<TextInput.Icon icon="phone-outline" />} />
          <HelperText type="error" visible={touched && Boolean(errs.phone)}>{errs.phone}</HelperText>

          <Pressable onPress={() => setSameWa((v) => !v)} style={styles.check} accessibilityRole="checkbox" accessibilityState={{ checked: sameWa }}>
            <MaterialCommunityIcons name={sameWa ? "checkbox-marked" : "checkbox-blank-outline"} size={22} color={BRAND} />
            <Text style={{ color: c.onSurface }}>رقم الواتساب هو نفس رقم الموبايل</Text>
          </Pressable>
          {!sameWa && (
            <>
              <TextInput mode="outlined" label="رقم الواتساب" value={whatsapp} onChangeText={setWhatsapp} keyboardType="phone-pad" maxLength={16} error={touched && Boolean(errs.whatsapp)} left={<TextInput.Icon icon="whatsapp" />} />
              <HelperText type="error" visible={touched && Boolean(errs.whatsapp)}>{errs.whatsapp}</HelperText>
            </>
          )}

          <TextInput mode="outlined" style={{ marginTop: 8 }} label="اسم المحل / النشاط (اختياري)" value={businessName} onChangeText={setBusinessName} maxLength={100} left={<TextInput.Icon icon="storefront-outline" />} />
          <TextInput mode="outlined" style={{ marginTop: 12 }} label="المدينة أو المنطقة (اختياري)" value={city} onChangeText={setCity} maxLength={80} left={<TextInput.Icon icon="map-marker-outline" />} />
          <TextInput mode="outlined" style={{ marginTop: 12 }} label="ملاحظات (اختياري)" value={notes} onChangeText={setNotes} maxLength={500} multiline numberOfLines={3} />

          {error && <HelperText type="error" visible>{error}</HelperText>}

          <Button mode="contained" buttonColor={ACCENT} textColor="#1F1300" loading={busy} disabled={busy} onPress={submit} style={{ marginTop: 16, borderRadius: 14 }} contentStyle={{ height: 50 }}>
            حفظ وإرسال الطلب
          </Button>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, paddingBottom: 32 },
  hero: { backgroundColor: BRAND, borderRadius: 20, padding: 20, gap: 6, marginBottom: 18 },
  heroTitle: { color: "#fff", fontSize: 20, fontWeight: "800" },
  heroText: { color: BRAND_CONTAINER, fontSize: 14, lineHeight: 21 },
  label: { fontSize: 15, fontWeight: "800", marginBottom: 10 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  type: { width: "31%", flexGrow: 1, borderWidth: 1.5, borderRadius: 14, paddingVertical: 14, alignItems: "center", gap: 6 },
  check: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 6, marginBottom: 6 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  okIcon: { width: 96, height: 96, borderRadius: 48, backgroundColor: "#D1FAE5", alignItems: "center", justifyContent: "center", marginBottom: 16 },
  h1: { fontSize: 22, fontWeight: "800" },
});
