import type { ReactNode } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@/components/Icon";
import { BackButton } from "@/components/BackButton";
import { ACCENT, BRAND } from "@/lib/theme";

/** White page header: round back button, bold title, small subtitle. */
export function PageHeader({ title, subtitle, onBack }: { title: string; subtitle?: string; onBack?: () => void }) {
  const c = useTheme().colors;
  return (
    <SafeAreaView edges={["top"]} style={[s.header, { backgroundColor: c.surface, borderBottomColor: c.outlineVariant }]}>
      <BackButton onPress={onBack} />
      <View style={{ flex: 1 }}>
        <Text style={[s.hTitle, { color: c.onSurface }]}>{title}</Text>
        {!!subtitle && <Text numberOfLines={1} style={[s.hSub, { color: c.onSurfaceVariant }]}>{subtitle}</Text>}
      </View>
    </SafeAreaView>
  );
}

/** Big bold section heading used across checkout, payment and receipt. */
export function BigTitle({ children, action }: { children: string; action?: ReactNode }) {
  const c = useTheme().colors;
  return (
    <View style={s.bigRow}>
      <Text style={[s.big, { color: c.onSurface }]}>{children}</Text>
      {action}
    </View>
  );
}

/** "لقد وفّرت" strip above the checkout button. */
export function SavedStrip({ amount }: { amount: string }) {
  return (
    <View style={s.saved}>
      <View style={s.savedIcon}>
        <MaterialCommunityIcons name="piggy-bank" size={22} color="#fff" />
      </View>
      <Text style={s.savedText}>
        لقد وفّرت <Text style={s.hl}>{amount}</Text>
      </Text>
    </View>
  );
}

/** "آلية عمل الرسوم" bottom sheet. */
export function FeesSheet({ visible, onClose, minFee, maxFee }: { visible: boolean; onClose: () => void; minFee?: string; maxFee?: string }) {
  const c = useTheme().colors;
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={s.backdrop} onPress={onClose} accessibilityLabel="إغلاق" />
      <View style={[s.sheet, { backgroundColor: c.surface }]}>
        <View style={[s.grab, { backgroundColor: c.outlineVariant }]} />
        <Pressable onPress={onClose} style={[s.close, { borderColor: c.outlineVariant }]} accessibilityRole="button" accessibilityLabel="إغلاق">
          <MaterialCommunityIcons name="close" size={20} color={c.onSurface} />
        </Pressable>
        <Text style={[s.big, { color: c.onSurface, marginVertical: 12 }]}>آلية عمل الرسوم</Text>
        <FeeItem icon="moped" title="رسوم التوصيل">
          {`بتختلف رسوم التوصيل حسب بُعدك عن المتجر ومنطقتك. كل ما كنت أقرب، الرسوم بتقل.${minFee && maxFee ? ` بتبدأ من ${minFee} لحد ${maxFee}.` : ""}`}
        </FeeItem>
        <FeeItem icon="storefront-outline" title="استلم بنفسك">
          اختار «استلم بنفسك» ووفّر رسوم التوصيل والإكرامية بالكامل.
        </FeeItem>
        <FeeItem icon="crown-outline" title="AHO Plus">
          مشتركين AHO Plus بيستمتعوا بتوصيل مجاني وعروض حصرية.
        </FeeItem>
        <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
          <Pressable onPress={onClose} style={[s.btn, { backgroundColor: BRAND, flex: 1 }]} accessibilityRole="button">
            <Text style={{ color: "#fff", fontWeight: "800", fontSize: 16 }}>رجوع</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function FeeItem({ icon, title, children }: { icon: string; title: string; children: string }) {
  const c = useTheme().colors;
  return (
    <View style={s.feeRow}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 16, fontWeight: "800", color: c.onSurface, textAlign: "left" }}>{title}</Text>
        <Text style={{ fontSize: 14, color: c.onSurfaceVariant, textAlign: "left", lineHeight: 22, marginTop: 4 }}>{children}</Text>
      </View>
      <View style={s.feeIcon}>
        <MaterialCommunityIcons name={icon as never} size={30} color={ACCENT} />
      </View>
    </View>
  );
}

/** Dashed tear line for receipt-style cards. */
export function Dashed() {
  const c = useTheme().colors;
  return <View style={{ borderTopWidth: 1, borderStyle: "dashed", borderColor: c.outline, marginVertical: 12 }} />;
}

const s = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, paddingBottom: 10, borderBottomWidth: 1 },
  hTitle: { fontSize: 20, fontWeight: "900", textAlign: "left" },
  hSub: { fontSize: 13, textAlign: "left" },
  bigRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 },
  big: { fontSize: 22, fontWeight: "900", textAlign: "left" },
  saved: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#FEF3C7", paddingHorizontal: 16, paddingVertical: 10 },
  savedIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: ACCENT, alignItems: "center", justifyContent: "center" },
  savedText: { flex: 1, fontSize: 15, fontWeight: "800", color: "#3B2400", textAlign: "left" },
  hl: { backgroundColor: "#FDE68A" },
  backdrop: { flex: 1, backgroundColor: "rgba(15,23,42,0.45)" },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, paddingBottom: 32 },
  grab: { alignSelf: "center", width: 48, height: 5, borderRadius: 99, marginBottom: 8 },
  close: { alignSelf: "flex-end", width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  feeRow: { flexDirection: "row", alignItems: "flex-start", gap: 14, marginBottom: 18 },
  feeIcon: { width: 52, height: 52, borderRadius: 16, backgroundColor: "rgba(245,158,11,0.12)", alignItems: "center", justifyContent: "center" },
  btn: { height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center" },
});
