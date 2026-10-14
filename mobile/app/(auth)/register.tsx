import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@/components/Icon";
import { ApiError, api, type AuthTokens } from "@/lib/api";
import { EMAIL_RE, extractTokens, sendOtp, setPendingAuth } from "@/lib/otp";
import { C, Card, ErrorText, Field, LinkText, LogoBox, PrimaryButton } from "@/components/AuthUI";

export default function Register() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError(null);
    const e = email.trim().toLowerCase();
    const p = phone.trim();
    if (name.trim().length < 2) return setError("اكتب اسمك بالكامل");
    if (!EMAIL_RE.test(e)) return setError("البريد الإلكتروني غير صحيح. مثال: name@example.com");
    if (!/^(01\d{9}|\+201\d{9})$/.test(p)) return setError("رقم الهاتف غير صحيح. مثال: 01012345678");
    if (password.length < 6) return setError("كلمة المرور لازم تكون 6 حروف أو أرقام على الأقل");
    if (password !== confirm) return setError("كلمتا المرور غير متطابقتين");
    setLoading(true);
    try {
      const res = await api<AuthTokens>("/auth/register", {
        method: "POST",
        body: JSON.stringify({ name: name.trim(), email: e, phone: p, password, client: "mobile" }),
      });
      await sendOtp(e, "register");
      setPendingAuth({ email: e, purpose: "register", tokens: extractTokens(res) });
      router.replace({ pathname: "/(auth)/verify", params: { email: e } });
    } catch (err) {
      setError(err instanceof ApiError || err instanceof Error ? err.message : "تعذر إنشاء الحساب");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Pressable onPress={() => router.back()} hitSlop={10}>
              <MaterialCommunityIcons name="arrow-right" size={22} color={C.text} />
            </Pressable>
            <View style={{ transform: [{ scale: 0.5 }], margin: -20 }}><LogoBox size={56} /></View>
          </View>
          <Text style={styles.h1}>إنشاء حساب جديد</Text>
          <Text style={styles.sub}>اكتب بياناتك وكلمة مرور واستخدمها في الدخول بعد كده</Text>
          <Card>
            <Field label="الاسم بالكامل" icon="account-outline" value={name} onChange={setName} placeholder="محمد أحمد" />
            <Field label="البريد الإلكتروني" icon="email-outline" value={email} onChange={setEmail} placeholder="name@example.com" keyboard="email-address" ltr />
            <Field label="رقم الموبايل" icon="phone-outline" value={phone} onChange={setPhone} placeholder="01012345678" keyboard="phone-pad" ltr />
            <Field label="كلمة المرور" icon="lock-outline" value={password} onChange={setPassword} placeholder="••••••••" secure ltr />
            <Field label="تأكيد كلمة المرور" icon="lock-check-outline" value={confirm} onChange={setConfirm} placeholder="••••••••" secure ltr />
            {error && <ErrorText>{error}</ErrorText>}
            <PrimaryButton title={loading ? "جارٍ الإنشاء..." : "إنشاء الحساب"} onPress={submit} loading={loading} />
            <View style={styles.row}>
              <Text style={{ color: C.muted }}>عندك حساب؟ </Text>
              <LinkText title="سجّل دخول" onPress={() => router.replace("/(auth)/login")} />
            </View>
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 20, paddingBottom: 40, width: "100%", maxWidth: 480, alignSelf: "center" },
  header: { flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  h1: { fontSize: 24, fontWeight: "900", color: C.text, textAlign: "right" },
  sub: { fontSize: 13, color: C.muted, textAlign: "right", marginTop: 6, marginBottom: 18 },
  row: { flexDirection: "row-reverse", justifyContent: "center", alignItems: "center", marginTop: 4 },
});
