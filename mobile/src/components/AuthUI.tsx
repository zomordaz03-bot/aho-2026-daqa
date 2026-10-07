import { ReactNode, useState } from "react";
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { BRAND } from "@/lib/theme";

// Light design tokens mirroring the website preview.
export const C = {
  bg: "#F7F8FC",
  card: "#FFFFFF",
  border: "#E3E7F0",
  text: "#0F172A",
  muted: "#64748B",
  input: "#F8FAFC",
  danger: "#DC2626",
};

export function LogoBox({ size = 80 }: { size?: number }) {
  return (
    <View style={s.logoBox}>
      <Image source={require("../../assets/icon.png")} style={{ width: size, height: size, borderRadius: 16 }} />
    </View>
  );
}

export function Card({ children }: { children: ReactNode }) {
  return <View style={s.card}>{children}</View>;
}

export function Field(props: {
  label: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  secure?: boolean;
  keyboard?: "email-address" | "phone-pad" | "default" | "number-pad";
  ltr?: boolean;
}) {
  const [hidden, setHidden] = useState(true);
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={s.label}>{props.label}</Text>
      <View style={s.inputWrap}>
        <MaterialCommunityIcons name={props.icon} size={18} color={C.muted} />
        <TextInput
          value={props.value}
          onChangeText={props.onChange}
          placeholder={props.placeholder}
          placeholderTextColor="#94A3B8"
          secureTextEntry={props.secure && hidden}
          keyboardType={props.keyboard ?? "default"}
          autoCapitalize="none"
          autoCorrect={false}
          style={[s.input, { textAlign: props.ltr ? "left" : "right", writingDirection: props.ltr ? "ltr" : "rtl" }]}
        />
        {props.secure && (
          <Pressable onPress={() => setHidden((v) => !v)} hitSlop={10}>
            <MaterialCommunityIcons name={hidden ? "eye-outline" : "eye-off-outline"} size={18} color={C.muted} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

export function PrimaryButton({ title, onPress, loading, disabled }: { title: string; onPress: () => void; loading?: boolean; disabled?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [s.btn, (disabled || loading) && { opacity: 0.6 }, pressed && { opacity: 0.9 }]}
    >
      {loading && <ActivityIndicator color="#fff" size="small" />}
      <Text style={s.btnText}>{title}</Text>
    </Pressable>
  );
}

export function LinkText({ title, onPress, color = BRAND }: { title: string; onPress: () => void; color?: string }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} style={{ paddingVertical: 8, alignItems: "center" }}>
      <Text style={{ color, fontWeight: "700", fontSize: 14 }}>{title}</Text>
    </Pressable>
  );
}

export function ErrorText({ children }: { children: ReactNode }) {
  return <Text style={{ color: C.danger, fontWeight: "600", textAlign: "center", marginTop: 4, marginBottom: 6 }}>{children}</Text>;
}

const s = StyleSheet.create({
  logoBox: { backgroundColor: "#fff", borderRadius: 24, padding: 14, elevation: 6, shadowColor: BRAND, shadowOpacity: 0.25, shadowRadius: 16 },
  card: {
    backgroundColor: C.card, borderRadius: 24, borderWidth: 1, borderColor: C.border, padding: 22,
    elevation: 4, shadowColor: BRAND, shadowOpacity: 0.12, shadowRadius: 18, shadowOffset: { width: 0, height: 8 },
  },
  label: { fontSize: 12, fontWeight: "700", color: C.muted, marginBottom: 6, textAlign: "right" },
  inputWrap: {
    flexDirection: "row-reverse", alignItems: "center", gap: 8, height: 50, borderRadius: 14,
    borderWidth: 1, borderColor: C.border, backgroundColor: C.input, paddingHorizontal: 12,
  },
  input: { flex: 1, fontSize: 15, color: C.text, paddingVertical: 0 },
  btn: { height: 50, borderRadius: 14, backgroundColor: BRAND, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 6 },
  btnText: { color: "#fff", fontWeight: "800", fontSize: 16 },
});
