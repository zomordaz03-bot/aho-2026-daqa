import { useState, useEffect, useRef } from "react";
import { Image, View } from "react-native";
import { Button, Checkbox, Icon, Text, useTheme } from "react-native-paper";
import type { CommerceOrder } from "../../../shared/rider-commerce";
import { canAccept, canRequestOperationsFunding, remainingOwnFunds } from "../../../shared/rider-commerce";
import type { CommerceAdapter } from "../lib/commerce-adapter";
import { mutation } from "../lib/commerce-adapter";
import { CommerceFrame, MoneyLine, styles } from "../components/CommerceFrame";

export default function CommerceOfferScreen(props: { order: CommerceOrder; api: CommerceAdapter;
  onAccepted: (order: CommerceOrder) => void; onRejected: () => void; onBack: () => void }) {
  return <OfferBody key={`${props.order.id}:${props.order.version}`} {...props} />;
}
function OfferBody({ order: incoming, api, onAccepted, onRejected, onBack }: {
  order: CommerceOrder; api: CommerceAdapter; onAccepted: (order: CommerceOrder) => void;
  onRejected: () => void; onBack: () => void;
}) {
  const theme = useTheme(), alive = useRef(true), locked = useRef(false);
  const [order, setOrder] = useState(incoming);
  const [funds, setFunds] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const remaining = remainingOwnFunds(order);
  const funding = order.operationsFunding;
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const fundingAction = async (action: "request" | "refresh" | "contact") => {
    if (locked.current || (action === "request" && !canRequestOperationsFunding(order))) return;
    locked.current = true; setBusy(true); setError("");
    try {
      if (action === "contact") {
        await api.contactOperations({ orderId: order.id, code: order.code, amountPiasters: remaining });
      } else {
        const updated = action === "request" && remaining !== null ? await api.requestOperationsFunding({
          ...mutation(order, "request-operations-funding"), amountPiasters: remaining,
        }) : await api.getOrder(order.id);
        if (updated.id !== order.id || updated.version < order.version || (action === "request" && updated.version === order.version)) throw new Error("تعذر تحديث تمويل الطلب");
        if (alive.current) { setOrder(updated); setFunds(false); }
      }
    } catch (e) { if (alive.current) setError(e instanceof Error ? e.message : "تعذر التواصل مع التشغيل"); }
    finally { locked.current = false; if (alive.current) setBusy(false); }
  };
  const submit = async (accept: boolean) => {
    if (locked.current || (accept && !canAccept(order, funds))) return;
    locked.current = true; setBusy(true); setError("");
    try {
      const updated = accept ? await api.accept({ ...mutation(order, "accept"), ownFundsConfirmed: funds }) :
        await api.reject({ ...mutation(order, "reject"), reason: order.mode === "kiosk" && !funds && remaining !== 0 ? "no_personal_funds" : "unavailable" });
      if (updated.id !== order.id || updated.version <= order.version || (accept && updated.stage !== "assigned")) throw new Error("تعذر تأكيد نتيجة الطلب");
      if (alive.current) { if (accept) onAccepted(updated); else onRejected(); }
    } catch (e) { if (alive.current) setError(e instanceof Error ? e.message : "تعذر تأكيد الطلب"); }
    finally { locked.current = false; if (alive.current) setBusy(false); }
  };
  return <CommerceFrame title="طلب جديد" onBack={onBack} footer={<>
    <Button mode="contained" icon="check" loading={busy} disabled={busy || !canAccept(order, funds)} onPress={() => void submit(true)}>قبول الطلب</Button>
    <Button mode="outlined" icon="close" disabled={busy || order.stage !== "offered"} onPress={() => void submit(false)}>{order.mode === "kiosk" && !funds && remaining !== 0 ? "رفض الطلب — لا تتوفر سيولة" : "رفض الطلب"}</Button>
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
      <MoneyLine label="مطلوب سيولة نقدية للشراء من أموالك الخاصة" amount={remaining} prominent />
      <MoneyLine label="إجمالي ميزانية شراء المنتجات" amount={order.purchaseBudgetPiasters} />
      <Text style={styles.note}>لو المبلغ مش معاك، تقدر تطلب تحويل ثمن المنتجات من فريق التشغيل أو ترفض بدون خصم أو تأثير على تقييمك أو أولوية الطلبات.</Text>
      <Text style={styles.note}>كشف آخر الوردية يخصم تمويل التشغيل المؤكد من حساب المشتريات؛ أجر التوصيل منفصل.</Text>
      {remaining !== 0 && <Checkbox.Item label="معايا المبلغ المتبقي وبوافق أدفعه من مالي" status={funds ? "checked" : "unchecked"} onPress={() => setFunds(!funds)} disabled={busy || remaining === null} position="leading" />}
      {funding && <>
        <Text style={styles.note}>{({ none: "لم يُطلب تمويل", requested: "طلب التحويل قيد المراجعة", approved: "تمت الموافقة — في انتظار تأكيد التحويل", transferred: "تحويل مسجل من التشغيل", rejected: "لم تتم الموافقة على التمويل" })[funding.status]}</Text>
        <MoneyLine label="حوّله التشغيل" amount={funding.transferredPiasters} />
        <MoneyLine label="أُعيد للتشغيل" amount={funding.returnedPiasters} />
        {funding.transferReference && <Text style={styles.note}>مرجع التحويل: {funding.transferReference}</Text>}
      </>}
      <Button mode="contained" icon="cash-fast" disabled={busy || !canRequestOperationsFunding(order)} onPress={() => void fundingAction("request")}>طلب تحويل من التشغيل</Button>
      <Button mode="outlined" icon="phone" disabled={busy} onPress={() => void fundingAction("contact")}>اتصال بفريق التشغيل</Button>
      <Button mode="text" icon="refresh" disabled={busy} onPress={() => void fundingAction("refresh")}>تحديث حالة التمويل</Button>
      <Text style={styles.note}>طلب التمويل أو المكالمة مش تأكيد تحويل. لازم التحويل يتأكد قبل الاعتماد عليه في الشراء.</Text>
    </View>}
    <MoneyLine label="أجر التوصيل — حساب منفصل" amount={order.courierEarningsPiasters} />
    <MoneyLine label="المطلوب تحصيله من العميل" amount={order.payment === "cash" ? order.totalPiasters : 0} />
    {error ? <Text style={[styles.error, { color: theme.colors.error }]} accessibilityRole="alert">{error}</Text> : null}
  </CommerceFrame>;
}