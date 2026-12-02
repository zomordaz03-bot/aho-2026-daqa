import { useEffect, useRef, useState } from "react";
import { Image, View } from "react-native";
import { Button, Checkbox, Dialog, Portal, Text, TextInput, useTheme } from "react-native-paper";
import { activeItems, allItemsPicked, awaitingCustomer, canReportUnavailable, canConfirmDelivery, canConfirmPickup, hasProof, validPoint, type CommerceOrder } from "../../../shared/rider-commerce";
import { mutation, type CommerceAdapter, type RiderDeviceAdapter, type OrderMutation } from "../lib/commerce-adapter";
import { CommerceFrame, MoneyLine, styles } from "../components/CommerceFrame";
import { LiveProofPanel } from "../components/LiveProofPanel";
import { parsePiasters } from "../lib/money-input";

export default function CommerceOrderScreen(props: { order: CommerceOrder; api: CommerceAdapter;
  device: RiderDeviceAdapter; onBack: () => void; onChanged: (order: CommerceOrder) => void }) {
  return <OrderBody key={props.order.id} {...props} />;
}
function OrderBody({ order: incoming, api, device, onBack, onChanged }: {
  order: CommerceOrder; api: CommerceAdapter; device: RiderDeviceAdapter;
  onBack: () => void; onChanged: (order: CommerceOrder) => void;
}) {
  const theme = useTheme(), alive = useRef(true), locked = useRef(false);
  const [order, setOrder] = useState(incoming), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const [amount, setAmount] = useState(""), [cashDialog, setCashDialog] = useState(false), [missing, setMissing] = useState<string | null>(null);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { setOrder(current => incoming.version > current.version ? incoming : current); }, [incoming]);
  const receive = (updated: CommerceOrder) => {
    if (updated.id !== order.id || updated.version < order.version) throw new Error("وصلت بيانات قديمة؛ حدّث الطلب");
    if (alive.current) { setOrder(current => updated.version >= current.version ? updated : current); onChanged(updated); }
  };
  const run = async (action: string, operation: (input: OrderMutation) => Promise<CommerceOrder>) => {
    if (locked.current) return;
    locked.current = true; setBusy(true); setError("");
    try { receive(await operation(mutation(order, action))); }
    catch (e) { if (alive.current) setError(e instanceof Error ? e.message : "تعذر تنفيذ الإجراء"); }
    finally { locked.current = false; if (alive.current) setBusy(false); }
  };
  const deviceAction = async (action: () => Promise<void>) => {
    try { await action(); } catch (e) { if (alive.current) setError(e instanceof Error ? e.message : "تعذر فتح الخدمة"); }
  };
  const pointAction = async (input: OrderMutation, pickup: boolean) => {
    const location = await device.getLocation();
    if (!validPoint(location)) throw new Error("تعذر تحديد الموقع");
    return pickup ? api.confirmPickup({ ...input, location }) : api.arriveCustomer({ ...input, location });
  };
  const proof = (stage: "purchase" | "pickup" | "delivery") => <LiveProofPanel key={`${order.id}:${stage}`} orderId={order.id} stage={stage}
    saved={hasProof(order, stage)} api={api} device={device} disabled={busy}
    onSaved={async () => { receive(await api.getOrder(order.id)); }} />;
  const isPicking = order.stage === "picking";
  const purchase = parsePiasters(amount);
  const terminal = order.stage === "delivered" || order.stage === "cancelled";
  const nextLabel = order.stage === "assigned" ? (order.mode === "mart" ? "وصلت للمخزن — بدء التجهيز" : "بدء شراء المنتجات") :
    isPicking ? "تم التجهيز والاستلام" : order.stage === "picked_up" ? "في طريقي للعميل" :
    order.stage === "on_the_way" ? "وصلت للعميل" : order.stage === "arrived_customer" ? "تأكيد تسليم الطلب" : "الطلب مكتمل";
  const nextEnabled = order.stage === "assigned" ? (order.mode !== "mart" || Boolean(order.warehouse && validPoint(order.warehouse.location))) :
    isPicking ? canConfirmPickup(order) : order.stage === "arrived_customer" ? canConfirmDelivery(order) :
    order.stage === "picked_up" || order.stage === "on_the_way";
  const next = async () => {
    if (!nextEnabled || busy) return;
    if (order.stage === "assigned") await run("start-picking", api.startPicking);
    else if (isPicking) await run("pickup", input => pointAction(input, true));
    else if (order.stage === "picked_up") await run("on-the-way", api.startDelivery);
    else if (order.stage === "on_the_way") await run("arrived", input => pointAction(input, false));
    else if (order.stage === "arrived_customer") await run("deliver", api.confirmDelivery);
  };
  return <CommerceFrame title={order.mode === "kiosk" ? "طلب AHO كشك" : "طلب AHO مارت"} onBack={onBack}
    footer={terminal ? <Button mode="outlined" icon="arrow-right" onPress={onBack}>الرجوع للطلبات</Button> :
      <Button mode="contained" icon="check" disabled={!nextEnabled || busy} loading={busy} onPress={() => void next()}>{nextLabel}</Button>}>
    <View style={[styles.panel, { backgroundColor: theme.colors.primaryContainer }]}>
      <Text variant="headlineSmall" style={styles.heading}>{order.code}</Text>
      <Text style={styles.note}>{({ offered: "طلب جديد", assigned: "تم قبول الطلب", picking: "جاري تجهيز المنتجات", picked_up: "تم الاستلام", on_the_way: "في الطريق للعميل", arrived_customer: "وصلت للعميل", delivered: "تم التسليم", cancelled: "تم الإلغاء" })[order.stage]}</Text>
    </View>
    {order.mode === "mart" ? <View style={styles.section}>
      <Text variant="titleMedium" style={styles.heading}>{order.warehouse?.name ?? "موقع المخزن غير متاح"}</Text>
      <Text style={styles.note}>{order.warehouse?.address}</Text>
      <Button mode="outlined" icon="navigation" disabled={!order.warehouse || !validPoint(order.warehouse.location)}
        onPress={() => { const warehouse = order.warehouse; if (warehouse) void deviceAction(() => device.navigateTo(warehouse.location)); }}>الاتجاه للمخزن</Button>
    </View> : <Text style={styles.note}>اشتري المنتجات من كشك في طريقك. لو صنف مش متوفر، اتصل بالعميل قبل أي تغيير.</Text>}
    <View style={styles.section}>
      <Text variant="titleMedium" style={styles.heading}>{isPicking ? "تجهيز المنتجات" : "المنتجات"}</Text>
      {order.items.map(item => <View key={item.id} style={[styles.item, { borderColor: theme.colors.outlineVariant }]}>
        {item.imageUrl && <Image source={{ uri: item.imageUrl }} style={styles.image} accessibilityLabel={item.name} />}
        <View style={{ flex: 1 }}><Text style={[styles.heading, item.availability === "removed" && { textDecorationLine: "line-through" }]}>{item.name}</Text><Text style={styles.note}>الكمية: {item.quantity}</Text>
          {item.availability === "pending_customer" && <Text style={[styles.note, { color: theme.colors.error }]}>غير متوفر — في انتظار قرار العميل</Text>}
          {item.availability === "removed" && <Text style={styles.note}>اتشال من الطلب — متشتريهوش</Text>}
          {item.availability === "replaced" && <Text style={styles.note}>البديل: {item.replacementName ?? "حسب اتفاقك مع العميل"}</Text>}
          {canReportUnavailable(order, item.id) && <Button compact mode="text" icon="close-circle-outline" disabled={busy} onPress={() => setMissing(item.id)}>غير متوفر</Button>}
        </View>
        {item.availability !== "removed" && <Checkbox status={order.checkedItemIds.includes(item.id) ? "checked" : "unchecked"} disabled={!isPicking || busy || item.availability === "pending_customer"}
          accessibilityLabel={`تجهيز ${item.name}`} onPress={() => {
            const itemIds = order.checkedItemIds.includes(item.id) ? order.checkedItemIds.filter(id => id !== item.id) : [...order.checkedItemIds, item.id];
            void run(`items:${itemIds.join(",")}`, input => api.setPickedItems({ ...input, itemIds }));
          }} />}
      </View>)}
      {isPicking && <Text style={styles.note}>{activeItems(order).filter(item => order.checkedItemIds.includes(item.id)).length} / {activeItems(order).length} أصناف مجهزة</Text>}
      {awaitingCustomer(order) && <Text style={[styles.note, { color: theme.colors.error }]}>اتصل بالعميل وأكد عليه إن الصنف مش موجود. العميل هيختار من التطبيق: يستبدله أو يشيله، ولو دافع أونلاين فلوسه بترجع لمحفظته.</Text>}
    </View>
    <View style={styles.section}>
      <Text variant="titleMedium" style={styles.heading}>العميل</Text>
      <Text style={styles.note}>{order.customer.name} · {order.customer.address}</Text>
      <Button mode="outlined" icon="phone" disabled={!order.customer.phone || terminal} onPress={() => {
        const phone = order.customer.phone; if (phone) void deviceAction(() => device.callCustomer(phone));
      }}>اتصال بالعميل</Button>
      <Button mode="outlined" icon="map-marker" disabled={!order.customer.location || !validPoint(order.customer.location) || terminal}
        onPress={() => { const point = order.customer.location; if (point) void deviceAction(() => device.navigateTo(point)); }}>الاتجاه للعميل</Button>
    </View>
    {isPicking && order.mode === "kiosk" && <View style={styles.section}>
      {proof("purchase")}
      <MoneyLine label="ثمن المنتجات المعتمد" amount={order.approvedPurchasePiasters} />
      <Text style={styles.note}>ثمن الشراء الفعلي بالجنيه</Text>
      <TextInput mode="outlined" accessibilityLabel="ثمن الشراء الفعلي بالجنيه" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" disabled={busy} />
      <Button mode="outlined" icon="receipt" disabled={busy || purchase === null || !hasProof(order, "purchase")} onPress={() => {
        const receipt = order.proofs.find(p => p.stage === "purchase" && p.verified && p.orderId === order.id);
        if (purchase !== null && receipt) void run(`purchase:${purchase}`, input => api.requestPurchaseApproval({ ...input, amountPiasters: purchase, proofId: receipt.id }));
      }}>إرسال ثمن الشراء للاعتماد</Button>
    </View>}
    {isPicking && proof("pickup")}
    {isPicking && !allItemsPicked(order) && <Text style={styles.note}>باقي أصناف لم يتم تجهيزها</Text>}
    {order.stage === "arrived_customer" && <View style={styles.section}>
      {proof("delivery")}
      <MoneyLine label="المطلوب من العميل" amount={order.payment === "cash" ? order.totalPiasters : 0} prominent />
      {order.payment === "cash" ? <Button mode="outlined" icon="cash-check" disabled={busy || order.cashCollectedPiasters === order.totalPiasters}
        onPress={() => setCashDialog(true)}>{order.cashCollectedPiasters === order.totalPiasters ? "تم تأكيد تحصيل المبلغ" : "تأكيد التحصيل النقدي"}</Button> :
        <Text style={styles.note}>{order.paymentConfirmed ? "الدفع على التطبيق مؤكد — لا تحصل كاش" : "الدفع لم يؤكد بعد؛ لا تسلّم الطلب"}</Text>}
    </View>}
    {error && <Text style={[styles.error, { color: theme.colors.error }]} accessibilityRole="alert">{error}</Text>}
    <Portal><Dialog visible={missing !== null} onDismiss={() => { if (!busy) setMissing(null); }}>
      <Dialog.Title style={styles.right}>الصنف مش متوفر؟</Dialog.Title>
      <Dialog.Content><Text style={styles.note}>هنبلغ العميل يختار بديل أو يشيل الصنف. اتصل بيه بعدها وأكد عليه قبل ما تكمل.</Text></Dialog.Content>
      <Dialog.Actions><Button disabled={busy} onPress={() => setMissing(null)}>رجوع</Button><Button disabled={busy} onPress={() => {
        const itemId = missing; if (!itemId) return;
        void run(`unavailable:${itemId}`, input => api.reportUnavailable({ ...input, itemId })).then(() => {
          if (alive.current) setMissing(null);
          const phone = order.customer.phone; if (phone) void deviceAction(() => device.callCustomer(phone));
        });
      }}>بلّغ واتصل بالعميل</Button></Dialog.Actions>
    </Dialog></Portal>
    <Portal><Dialog visible={cashDialog} onDismiss={() => { if (!busy) setCashDialog(false); }}>
      <Dialog.Title style={styles.right}>تأكيد استلام المبلغ</Dialog.Title>
      <Dialog.Content><MoneyLine label="استلمت من العميل" amount={order.totalPiasters} prominent /></Dialog.Content>
      <Dialog.Actions><Button disabled={busy} onPress={() => setCashDialog(false)}>رجوع</Button><Button disabled={busy} onPress={() => {
        void run("cash", input => api.confirmCash({ ...input, amountPiasters: order.totalPiasters })).then(() => { if (alive.current) setCashDialog(false); });
      }}>نعم، استلمت المبلغ</Button></Dialog.Actions>
    </Dialog></Portal>
  </CommerceFrame>;
}