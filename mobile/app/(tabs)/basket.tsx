import { useTabBarSpace } from "@/lib/tab-bar-space";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Button, useTheme } from "react-native-paper";
import { useRouter } from "expo-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { MaterialCommunityIcons } from "@/components/Icon";
import { productPhoto } from "@/lib/pharmacy-images";
import { AppImage } from "@/components/AppImage";
import { BasketHeader } from "@/components/BasketHeader";
import { EmptyBasket } from "@/components/EmptyBasket";
import { cart, cartCount, cartSubtotal, totalCount, useAllBaskets, useCart } from "@/lib/cart";
import { api } from "@/lib/api";
import { PrescriptionScan } from "@/components/PrescriptionScan";
import { storeQuery } from "@/lib/queries";
import { formatEGP } from "@/lib/format";
import { addressesQuery, useSelectedAddress } from "@/lib/addresses";
import { ACCENT, ACCENT_ON, BRAND, BRAND_ON, brandTint } from "@/lib/theme";
import type { Address } from "@/lib/types";
import { ConfirmDialog } from "@/components/AppDialog";
import { useBasketQuote } from "@/lib/order-quote";
import { dirIcon } from "@/lib/direction";

// Mirrors the website cart: brand header, item cards, delivery address,
// group-order entry, promo code, summary and a full-width checkout button.
type CouponResult = { code: string; discount: number; message?: string };
const GREEN = "#059669";
/** Soft AHO-blue canvas instead of a plain white page. */


export default function BasketTab() {
  const tabSpace = useTabBarSpace();
  const c = useTheme().colors;
  const router = useRouter();
  const state = useCart();
  const storeQ = useQuery({ ...storeQuery(state.storeId ?? ""), enabled: Boolean(state.storeId) });
  const all = useAllBaskets();
  const multiStore = all.baskets.length > 1;
  const addresses = useQuery(addressesQuery());
  const { address, select } = useSelectedAddress(addresses.data);

  const [code, setCode] = useState("");
  const [coupon, setCoupon] = useState<CouponResult | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => { setCoupon(null); setPromoError(null); setCode(""); }, [state.storeId]);

  const subtotal = cartSubtotal(state);
  // Same server quote as checkout, so the basket never shows a different price.
  const priced = useBasketQuote(state, coupon?.code, coupon?.discount ?? 0);
  const delivery = priced.delivery;
  const discount = priced.discount;
  const total = priced.total;

  const applyCoupon = useMutation({
    mutationFn: (value: string) =>
      api<CouponResult>("/public/coupons/validate", {
        method: "POST",
        body: JSON.stringify({ code: value, subtotal, storeId: state.storeId }),
      }),
    onSuccess: (data) => {
      setCoupon(data);
      setPromoError(null);
      setCode("");
    },
    onError: (e: Error) => {
      setCoupon(null);
      setPromoError(e.message || "الكوبون غير صالح");
    },
  });

  const header = <BasketHeader count={totalCount(all)} stores={all.baskets.length} />;
  if (!state.lines.length && !state.prescription) {
    return <View style={{ flex: 1, backgroundColor: c.background }}>{header}<EmptyBasket /></View>;
  }

  const list = addresses.data ?? [];

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      {header}
      <ConfirmDialog visible={confirmClear} title="تفريغ السلة؟" body="هنشيل أصناف المتجر ده بس."
        cancelLabel="إلغاء" confirmLabel="تفريغ" onDismiss={() => setConfirmClear(false)}
        onConfirm={() => { setConfirmClear(false); cart.clear(); }} />
      <ScrollView contentContainerStyle={{ paddingBottom: 24, width: "100%", maxWidth: 720, alignSelf: "center" }} keyboardShouldPersistTaps="handled">
        <View style={[styles.storeHeading, { borderBottomColor: c.outlineVariant }]}>
          <View style={[styles.storeIcon, { backgroundColor: c.primaryContainer }]}><MaterialCommunityIcons name="storefront-outline" size={24} color={c.primary} /></View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={2} style={{ color: c.onSurface, fontSize: 18, fontWeight: "800" }}>{state.storeName ?? "المتجر"}</Text>
            <Text style={{ color: c.onSurfaceVariant, marginTop: 4 }}>{cartCount(state)} قطعة</Text>
          </View>
          <Button compact textColor={c.error} onPress={() => setConfirmClear(true)}>تفريغ</Button>
        </View>

        {multiStore && (
          <View style={{ paddingHorizontal: 20, marginTop: 16, gap: 10 }}>
            <View style={[styles.multiInfo, { borderColor: c.secondary, backgroundColor: c.secondaryContainer }]}>
              <MaterialCommunityIcons name="store-plus-outline" size={20} color={ACCENT} />
              <Text style={{ flex: 1, fontSize: 12, color: c.onSurface, textAlign: "left" }}>
                طلب من {all.baskets.length} متاجر — كل متجر بيتوصّل كطلب منفصل برسوم توصيل خاصة بيه. كمّل طلب متجر، وبعده السلة التانية هتفتح لوحدها.
              </Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {all.baskets.map((b) => {
                const on = b.storeId === state.storeId;
                return (
                  <Pressable
                    key={b.storeId}
                    onPress={() => {
                      if (b.storeId) cart.setActive(b.storeId);
                      setCoupon(null);
                    }}
                    style={[styles.basketTab, { borderColor: on ? BRAND : c.outlineVariant, backgroundColor: on ? BRAND : c.surface }]}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: on }}
                  >
                    <Text style={{ fontSize: 13, fontWeight: "700", color: on ? BRAND_ON : c.onSurface }}>
                      {b.storeName ?? "متجر"} · {cartCount(b)}
                    </Text>
                    <Text style={{ fontSize: 11, color: on ? ACCENT : c.onSurfaceVariant }}>
                      {formatEGP(cartSubtotal(b) + b.deliveryFee)}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        )}

        {storeQ.data?.store.type === "pharmacy" && <View style={styles.section}><PrescriptionScan store={storeQ.data.store} /></View>}

        {/* Items */}
        <View style={{ paddingHorizontal: 20, marginTop: 16, gap: 8 }}>
          {state.lines.map((line) => (
            <View key={line.key} style={[styles.item, { backgroundColor: c.surface, borderColor: c.outlineVariant }]}>
              <View style={[styles.thumb, { backgroundColor: c.surfaceVariant }]}>
                <AppImage {...productPhoto({ name: line.name, image: line.image })} style={StyleSheet.absoluteFill} recyclingKey={line.key} decorative />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
                  <Text numberOfLines={2} style={{ flex: 1, fontSize: 14, fontWeight: "700", color: c.onSurface, textAlign: "left" }}>
                    {line.name}
                  </Text>
                  <Pressable onPress={() => cart.setQuantity(line.key, 0)} hitSlop={8} accessibilityLabel={`حذف ${line.name}`}>
                    <MaterialCommunityIcons name="trash-can-outline" size={18} color={c.onSurfaceVariant} />
                  </Pressable>
                </View>
                {!!line.options?.length && (
                  <Text numberOfLines={1} style={{ fontSize: 12, color: c.onSurfaceVariant, marginTop: 2, textAlign: "left" }}>
                    {line.options.join(" · ")}
                  </Text>
                )}
                <View style={{ marginTop: 8, flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center", justifyContent: "space-between" }}>
                  <View style={[styles.qty, { backgroundColor: c.secondaryContainer }]}>
                    <Pressable onPress={() => cart.setQuantity(line.key, line.quantity - 1)} style={styles.qtyBtn} accessibilityLabel="تقليل">
                      <MaterialCommunityIcons name="minus" size={14} color={c.onSurface} />
                    </Pressable>
                    <Text style={{ width: 24, textAlign: "center", fontSize: 14, fontWeight: "700", color: c.onSurface }}>{line.quantity}</Text>
                    <Pressable onPress={() => cart.setQuantity(line.key, line.quantity + 1)} style={styles.qtyBtn} accessibilityLabel="زيادة">
                      <MaterialCommunityIcons name="plus" size={14} color={c.onSurface} />
                    </Pressable>
                  </View>
                  <Text style={{ fontSize: 14, fontWeight: "700", color: BRAND }}>{formatEGP(line.price * line.quantity)}</Text>
                </View>
              </View>
            </View>
          ))}
        </View>

        {/* Delivery address */}
        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <View style={styles.rowGap}>
              <MaterialCommunityIcons name="map-marker" size={16} color={ACCENT} />
              <Text style={[styles.sectionTitle, { color: c.onSurface }]}>التوصيل إلى</Text>
            </View>
            <Pressable onPress={() => router.push("/addresses")} style={styles.rowGap} accessibilityRole="button">
              <MaterialCommunityIcons name="plus" size={14} color={BRAND} />
              <Text style={{ fontSize: 12, fontWeight: "700", color: BRAND }}>عنوان جديد</Text>
            </Pressable>
          </View>
          {list.length === 0 ? (
            <Pressable onPress={() => router.push("/addresses")} style={[styles.dashed, { borderColor: c.outlineVariant }]} accessibilityRole="button">
              <Text style={{ fontSize: 14, color: c.onSurfaceVariant, textAlign: "center" }}>أضف عنوان التوصيل لحساب الشحن والوقت</Text>
            </Pressable>
          ) : (
            <View style={{ gap: 8 }}>
              {list.map((a) => (
                <AddressRow key={a._id} address={a} active={a._id === address?._id} onSelect={() => select(a._id)} onEdit={() => router.push("/addresses")} />
              ))}
            </View>
          )}
          <View style={[styles.estimate, { backgroundColor: c.primaryContainer, borderColor: c.primary }]}>
            <View style={styles.rowGap}>
              <MaterialCommunityIcons name="clock-outline" size={16} color={BRAND} />
              <Text style={{ fontSize: 14, fontWeight: "700", color: c.onSurface }}>يُحسب نهائياً عند الإتمام</Text>
            </View>
            <View style={styles.rowGap}>
              <MaterialCommunityIcons name="bike" size={16} color={BRAND} />
              <Text style={{ fontSize: 14, fontWeight: "700", color: BRAND }}>{formatEGP(delivery)}</Text>
            </View>
          </View>
        </View>

        {/* Group order */}
        <View style={styles.section}>
          <Pressable onPress={() => router.push("/group-order")} style={[styles.groupCard, { backgroundColor: c.surface, borderColor: c.outlineVariant }]} accessibilityRole="button">
            <View style={[styles.groupIcon, { backgroundColor: c.secondaryContainer }]}>
              <MaterialCommunityIcons name="account-group-outline" size={20} color={ACCENT} />
            </View>
            <View style={{ flex: 1, alignItems: "flex-start" }}>
              <Text style={{ fontSize: 14, fontWeight: "800", color: c.onSurface }}>الطلب الجماعي</Text>
              <Text style={{ fontSize: 11, fontWeight: "600", color: c.onSurfaceVariant }}>اطلبوا مع بعض من نفس المتجر وادفع مرة واحدة</Text>
            </View>
          </Pressable>
        </View>

        {/* Promo */}
        <View style={styles.section}>
          <View style={[styles.rowGap, { marginBottom: 8 }]}>
            <MaterialCommunityIcons name="ticket-percent-outline" size={16} color={ACCENT} />
            <Text style={[styles.sectionTitle, { color: c.onSurface }]}>كود الخصم</Text>
          </View>
          {coupon ? (
            <View style={styles.promoOk}>
              <View style={[styles.rowGap, { flex: 1 }]}>
                <MaterialCommunityIcons name="check-circle" size={16} color={GREEN} />
                <View style={{ alignItems: "flex-start" }}>
                  <Text style={{ fontSize: 14, fontWeight: "700", color: GREEN }}>{coupon.code}</Text>
                  {!!coupon.message && <Text style={{ fontSize: 12, color: c.onSurfaceVariant }}>{coupon.message}</Text>}
                </View>
              </View>
              <Text style={{ fontSize: 14, fontWeight: "700", color: GREEN }}>- {formatEGP(discount)}</Text>
              <Pressable onPress={() => setCoupon(null)} style={[styles.xBtn, { backgroundColor: c.surface, borderColor: c.outlineVariant }]} accessibilityLabel="إزالة الكود">
                <MaterialCommunityIcons name="close" size={14} color={c.onSurfaceVariant} />
              </Pressable>
            </View>
          ) : (
            <>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <TextInput
                  value={code}
                  onChangeText={(v) => {
                    setCode(v);
                    setPromoError(null);
                  }}
                  onSubmitEditing={() => code.trim() && applyCoupon.mutate(code.trim().toUpperCase())}
                  placeholder="مثال: AHO10"
                  placeholderTextColor={c.onSurfaceVariant}
                  autoCapitalize="characters"
                  editable={!applyCoupon.isPending}
                  accessibilityLabel="كود الخصم"
                  style={[styles.input, { backgroundColor: c.surface, borderColor: promoError ? c.error : c.outlineVariant, color: c.onSurface }]}
                />
                <Pressable
                  onPress={() => applyCoupon.mutate(code.trim().toUpperCase())}
                  disabled={!code.trim() || applyCoupon.isPending}
                  style={[styles.applyBtn, { opacity: !code.trim() || applyCoupon.isPending ? 0.6 : 1 }]}
                  accessibilityRole="button"
                >
                  {applyCoupon.isPending && <ActivityIndicator size="small" color="#fff" />}
                  <Text style={styles.primaryText}>{applyCoupon.isPending ? "جارٍ التحقق..." : "تطبيق"}</Text>
                </Pressable>
              </View>
              {!!promoError && (
                <View style={[styles.rowGap, { marginTop: 8 }]}>
                  <MaterialCommunityIcons name="alert-circle-outline" size={14} color={c.error} />
                  <Text style={{ fontSize: 12, color: c.error }}>{promoError}</Text>
                </View>
              )}
            </>
          )}
        </View>

        {/* Summary */}
        <View style={styles.section}>
          <View style={[styles.summary, { backgroundColor: c.surface, borderColor: c.secondary, borderTopWidth: 4 }]}>
            <Row label="الإجمالي الفرعي" value={formatEGP(priced.subtotal)} />
            {discount > 0 && <Row label={coupon ? `خصم (${coupon.code})` : "خصم العروض"} value={`- ${formatEGP(discount)}`} color={GREEN} bold />}
            <Row label="رسوم التوصيل" value={formatEGP(delivery)} />
            <View style={{ height: 1, backgroundColor: c.outlineVariant, marginVertical: 4 }} />
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ fontSize: 16, fontWeight: "700", color: c.onSurface }}>الإجمالي</Text>
              <Text style={{ fontSize: 16, fontWeight: "700", color: BRAND }}>{state.prescription && !state.lines.length ? "بعد مراجعة الصيدلي" : formatEGP(total)}</Text>
            </View>
            {discount > 0 && <Text style={{ fontSize: 12, fontWeight: "700", color: GREEN, textAlign: "left" }}>وفّرت {formatEGP(discount)} في هذا الطلب 🎉</Text>}
          </View>
        </View>

      </ScrollView>
      <View style={[styles.checkoutBar, { backgroundColor: BRAND, borderTopColor: ACCENT, borderTopWidth: 3, paddingBottom: tabSpace }]}>
        <View style={styles.checkoutInner}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 8 }}>
            <Text style={{ color: BRAND_ON }}>إجمالي المتجر</Text>
            <Text style={{ color: ACCENT, fontWeight: "800", fontSize: 18 }}>{state.prescription && !state.lines.length ? "بعد مراجعة الصيدلي" : formatEGP(total)}</Text>
          </View>
          <Button mode="contained" buttonColor={ACCENT} textColor={ACCENT_ON} icon={({ size, color }) => <MaterialCommunityIcons name={dirIcon("arrow-left")} size={size} color={color} />} style={{ borderRadius: 8 }} contentStyle={{ minHeight: 50 }} onPress={() => router.push({ pathname: "/checkout", params: coupon ? { code: coupon.code, discount: String(coupon.discount) } : {} })}>{state.prescription && !state.lines.length ? "متابعة طلب الروشتة" : "متابعة لإتمام الطلب"}</Button>
        </View>
      </View>
    </View>
  );
}

function AddressRow({ address: a, active, onSelect, onEdit }: { address: Address; active: boolean; onSelect: () => void; onEdit: () => void }) {
  const c = useTheme().colors;
  const zoneName = typeof a.zoneId === "object" ? a.zoneId.nameAr : "";
  return (
    <View
      style={[
        styles.addr,
        active ? { borderColor: BRAND, backgroundColor: c.primaryContainer, borderWidth: 2 } : { borderColor: c.outlineVariant, backgroundColor: c.surface },
      ]}
    >
      <Pressable onPress={onSelect} style={{ flex: 1, minWidth: 0, alignItems: "flex-start" }} accessibilityRole="radio" accessibilityState={{ selected: active }}>
        <Text numberOfLines={1} style={{ fontSize: 14, fontWeight: "700", color: c.onSurface }}>
          {a.label || "عنوان"}
          {!!zoneName && <Text style={{ fontWeight: "400", color: c.onSurfaceVariant }}> · {zoneName}</Text>}
        </Text>
        <Text numberOfLines={1} style={{ fontSize: 12, color: c.onSurfaceVariant }}>{a.line1}</Text>
      </Pressable>
      <Pressable onPress={onEdit} style={[styles.editBtn, { backgroundColor: c.surfaceVariant }]} accessibilityLabel="تعديل العنوان">
        <MaterialCommunityIcons name="pencil-outline" size={14} color={BRAND} />
      </Pressable>
    </View>
  );
}

function Row({ label, value, color, bold }: { label: string; value: string; color?: string; bold?: boolean }) {
  const c = useTheme().colors;
  const col = color ?? c.onSurfaceVariant;
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
      <Text style={{ fontSize: 14, color: col, fontWeight: bold ? "700" : "400" }}>{label}</Text>
      <Text style={{ fontSize: 14, color: col, fontWeight: bold ? "700" : "400" }}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  storeHeading: { flexDirection: "row", alignItems: "center", gap: 12, marginHorizontal: 20, paddingVertical: 20, borderBottomWidth: 1 },
  storeIcon: { width: 48, height: 48, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  checkoutBar: { borderTopWidth: 1, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 16 },
  checkoutInner: { gap: 12, width: "100%", maxWidth: 680, alignSelf: "center" },
  multiInfo: { flexDirection: "row", gap: 10, alignItems: "flex-start", padding: 12, borderRadius: 14, borderWidth: 1, backgroundColor: "rgba(245,158,11,0.08)" },
  basketTab: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 14, borderWidth: 1, alignItems: "flex-start" },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 32 },
  emptyIcon: { width: 96, height: 96, borderRadius: 48, backgroundColor: brandTint(0.1), alignItems: "center", justifyContent: "center", marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: "700" },
  header: { backgroundColor: BRAND, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 24, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  item: { flexDirection: "row", gap: 12, borderRadius: 8, borderWidth: 1, padding: 12 },
  thumb: { width: 64, height: 64, borderRadius: 10, overflow: "hidden" },
  qty: { flexDirection: "row", alignItems: "center", borderRadius: 999 },
  qtyBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  section: { paddingHorizontal: 20, marginTop: 20 },
  sectionHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  sectionTitle: { fontSize: 14, fontWeight: "700" },
  rowGap: { flexDirection: "row", alignItems: "center", gap: 6 },
  dashed: { padding: 16, borderRadius: 16, borderWidth: 2, borderStyle: "dashed" },
  addr: { flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 12, borderWidth: 1, padding: 12 },
  editBtn: { width: 32, height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  estimate: { marginTop: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderRadius: 16, borderWidth: 1, borderColor: brandTint(0.25), backgroundColor: brandTint(0.05), padding: 12 },
  groupCard: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 16, borderWidth: 1, padding: 16 },
  groupIcon: { width: 40, height: 40, borderRadius: 16, backgroundColor: "rgba(245,158,11,0.15)", alignItems: "center", justifyContent: "center" },
  promoOk: { flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 16, borderWidth: 1, borderColor: "rgba(16,185,129,0.4)", backgroundColor: "rgba(16,185,129,0.1)", padding: 12 },
  xBtn: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  input: { flex: 1, height: 44, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, fontSize: 14, letterSpacing: 0, textAlign: "left" },
  applyBtn: { height: 44, paddingHorizontal: 20, borderRadius: 12, backgroundColor: BRAND, flexDirection: "row", alignItems: "center", gap: 6 },
  summary: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 8 },
  primaryBtn: { height: 48, borderRadius: 12, backgroundColor: BRAND, alignItems: "center", justifyContent: "center" },
  primaryText: { color: "#fff", fontSize: 14, fontWeight: "700" },
});
