import { useState } from "react";
import { View } from "react-native";
import { Button, Card, Text, TextInput, useTheme } from "react-native-paper";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@/components/Icon";
import { ordersRepo } from "@/lib/repository";
import { formatEGP } from "@/lib/format";
import { DANGER } from "@/lib/theme";
import type { Order, OrderItem } from "@/lib/types";
import { isPrepaid, pendingUnavailable, unavailableActions, walletRefund } from "@/lib/unavailable-items";

/** Customer decision for items the courier could not find; the server owns totals and wallet credit. */
export function UnavailableItemsCard({ order, onResolved }: { order: Order; onResolved: () => void }) {
  const pending = pendingUnavailable(order);
  const refunds = isPrepaid(order)
    ? (order.items ?? []).filter((i) => i.availability === "removed").map((i) => ({ item: i, refund: walletRefund(order, i) }))
    : [];
  if (pending.length === 0 && refunds.length === 0) return null;
  return (
    <View style={{ gap: 10 }}>
      {pending.map((item) => <PendingItem key={item._id} order={order} item={item} onResolved={onResolved} />)}
      {refunds.map(({ item, refund }) => refund && (
        <Card key={`refund-${item._id ?? item.name}`} mode="contained">
          <Card.Content style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
            <MaterialCommunityIcons name="wallet-outline" size={24} color="#1e40af" />
            <Text style={{ flex: 1, textAlign: "left" }}>
              {refund.credited
                ? `رجعنا ${formatEGP(refund.amount)} لمحفظة AHO Pay مقابل «${item.name}». تقدر تطلب بيها أو تسحبها.`
                : `هيرجع ${formatEGP(refund.amount)} لمحفظة AHO Pay مقابل «${item.name}» بمجرد التأكيد.`}
            </Text>
          </Card.Content>
        </Card>
      ))}
    </View>
  );
}

function PendingItem({ order, item, onResolved }: { order: Order; item: OrderItem; onResolved: () => void }) {
  const theme = useTheme();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [replacing, setReplacing] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const prepaid = isPrepaid(order);
  const refund = walletRefund(order, item);
  const actions = unavailableActions(order);
  const send = async (action: "remove" | "replace") => {
    if (busy || !item._id) return;
    setBusy(true); setError("");
    try {
      await ordersRepo.resolveUnavailable(order._id, item._id, action === "replace" ? { action, note: note.trim() } : { action });
      onResolved();
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "تعذّر حفظ اختيارك. جرّب تاني.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card mode="outlined" style={{ borderColor: DANGER }}>
      <Card.Content style={{ gap: 8 }}>
        <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
          <MaterialCommunityIcons name="alert-circle-outline" size={22} color={DANGER} />
          <Text style={{ flex: 1, fontWeight: "800", textAlign: "left" }}>{`«${item.name}» مش متوفر`}</Text>
        </View>
        <Text style={{ textAlign: "left", color: theme.colors.onSurfaceVariant }}>
          {prepaid
            ? `المندوب أكد إن الصنف مش موجود. هيتشال من الطلب ويرجع ${formatEGP(refund?.amount ?? 0)} لمحفظة AHO Pay، وتقدر تطلب بيها أو تسحبها.`
            : "المندوب أكد إن الصنف مش موجود. تحب تستبدله بحاجة تانية ولا نشيله من الطلب؟"}
        </Text>
        {replacing && (
          <TextInput mode="outlined" label="اكتب البديل اللي تحبه" value={note} onChangeText={setNote} maxLength={120} disabled={busy} />
        )}
        {!!error && <Text style={{ color: DANGER, textAlign: "left" }} accessibilityRole="alert">{error}</Text>}
        <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
          {actions.includes("replace") && (replacing
            ? <Button mode="contained" icon="swap-horizontal" loading={busy} disabled={busy || note.trim().length < 2} onPress={() => void send("replace")}>تأكيد البديل</Button>
            : <Button mode="contained" icon="swap-horizontal" disabled={busy} onPress={() => setReplacing(true)}>استبدال الصنف</Button>)}
          <Button mode={prepaid ? "contained" : "outlined"} icon="delete-outline" loading={busy && !replacing} disabled={busy} onPress={() => void send("remove")}>
            {prepaid ? "موافق، شيله ورجّع الفلوس للمحفظة" : "شيله من الطلب"}
          </Button>
          <Button mode="text" icon="message-text-outline" disabled={busy} onPress={() => router.push(`/order-chat/${order._id}`)}>كلّم المتجر</Button>
        </View>
      </Card.Content>
    </Card>
  );
}
