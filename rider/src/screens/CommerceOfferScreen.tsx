import { useState, useEffect, useRef } from "react";
import { Image, View } from "react-native";
import { Button, Checkbox, Icon, Text, useTheme } from "react-native-paper";
import type { CommerceOrder } from "../../../shared/rider-commerce";
import { canAccept } from "../../../shared/rider-commerce";
import type { CommerceAdapter } from "../lib/commerce-adapter";
import { mutation } from "../lib/commerce-adapter";
import { CommerceFrame, MoneyLine, styles } from "../components/CommerceFrame";

export default function CommerceOfferScreen(props: { order: CommerceOrder; api: CommerceAdapter;
  onAccepted: (order: CommerceOrder) => void; onRejected: () => void; onBack: () => void }) {
  return <OfferBody key={`${props.order.id}:${props.order.version}`} {...props} />;
}
function OfferBody({ order, api, onAccepted, onRejected, onBack }: {
  order: CommerceOrder; api: CommerceAdapter; onAccepted: (order: CommerceOrder) => void;
  onRejected: () => void; onBack: () => void;
}) {
  const theme = useTheme(), alive = useRef(true), locked = useRef(false);
  const [funds, setFunds] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState("");
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const submit = async (accept: boolean) => {
    if (locked.current || (accept && !canAccept(order, funds))) return;
    locked.current = true; setBusy(true); setError("");
    try {
      const updated = accept ? await api.accept({ ...mutation(order, "accept"), ownFundsConfirmed: funds }) :
        await api.reject({ ...mutation(order, "reject"), reason: order.mode === "kiosk" && !funds ? "no_personal_funds" : "unavailable" });
      if (updated.id !== order.id || updated.version <= order.version || (accept && updated.stage !== "assigned")) throw new Error("تعذر تأكيد نتيجة الطلب");
      if (alive.current) { if (accept) onAccepted(updated); else onRejected(); }
    } catch (e) { if (alive.current) setError(e instanceof Error ? e.message : "تعذر تأكيد الطلب"); }
    finally { locked.current = false; if (alive.current) setBusy(false); }
  };
  return <CommerceFrame title="طلب جديد" onBack={onBack} footer={<>
    <Button mode="contained" icon="check" loading={busy} disabled={busy || !canAccept(order, funds)} onPress={() => void submit(true)}>قبول الطلب</Button>
    <Button mode="outlined" icon="close" disabled={busy || order.stage !== "offered"} onPress={() => void submit(false)}>{order.mode === "kiosk" && !funds ? "المبلغ مش متاح معايا" : "رفض الطلب"}</Button>
  </>}>
    <View style={[styles.panel, { backgroundColor: theme.colors.primaryContainer }]}>
      <Text variant="headlineMedium" style={[styles.heading, { color: theme.colors.onPrimaryContainer }]}>{order.mode === "kiosk" ? "AHO كشك" : "AHO مارت"}</Text>
      <Text style={styles.note}>{order.code} · {order.payment === "cash" ? "دفع نقدي" : "دفع على التطبيق"}</Text>
    </View>
    <Text variant="titleMedium" style={styles.heading}>{order.mode === "kiosk" ? "شراء من كشك في طريقك للعميل" : order.warehouse?.name ?? "موقع المخزن غير محدد"}</Text>
    <Text style={styles.note}>{order.customer.address}</Text>
    <View style={styles.section}>
      <Text variant="titleMedium" style={styles.heading}>تفاصيل الطلب</Text>
      {order.items.map(item => <View key={item.id} style={[styles.item, { borderColor: theme.colors.outlineVariant }]}>
        {item.imageUrl ? <Image source={{ uri: item.imageUrl }} style={styles.image} accessibilityLabel={item.name} /> : <Icon source="package-variant-closed" size={28} color={theme.colors.primary} />}
        <Text style={styles.label}>{item.name} × {item.quantity}</Text><Text>{(item.totalPiasters / 100).toLocaleString("ar-EG")} ج.م</Text>
      </View>)}
    </View>
    {order.mode === "kiosk" && <View style={[styles.panel, { backgroundColor: theme.colors.secondaryContainer }]}>
      <MoneyLine label="مبلغ الشراء المطلوب من مالك" amount={order.purchaseBudgetPiasters} prominent />
      <Text style={styles.note}>{order.payment === "online" ? "ثمن المنتجات المعتمد يرجع لك آخر الوردية. أجر التوصيل منفصل." : "تسترد ثمن المنتجات من تحصيل العميل؛ باقي المبلغ يدخل كشف التوريد."}</Text>
      <Checkbox.Item label="معايا مبلغ الشراء وبوافق أدفعه من مالي" status={funds ? "checked" : "unchecked"} onPress={() => setFunds(!funds)} disabled={busy} position="leading" />
    </View>}
    <MoneyLine label="أجر التوصيل — حساب منفصل" amount={order.courierEarningsPiasters} />
    <MoneyLine label="المطلوب تحصيله من العميل" amount={order.payment === "cash" ? order.totalPiasters : 0} />
    {error ? <Text style={[styles.error, { color: theme.colors.error }]} accessibilityRole="alert">{error}</Text> : null}
  </CommerceFrame>;
}