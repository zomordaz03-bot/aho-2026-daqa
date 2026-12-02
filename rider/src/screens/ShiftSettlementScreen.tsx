import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { Button, Dialog, Portal, Text, useTheme } from "react-native-paper";
import { statementIsConsistent, type ShiftStatement } from "../../../shared/rider-commerce";
import type { CommerceAdapter } from "../lib/commerce-adapter";
import { CommerceFrame, MoneyLine, styles } from "../components/CommerceFrame";

export default function ShiftSettlementScreen(props: { statement: ShiftStatement; api: CommerceAdapter; onBack: () => void }) {
  return <StatementBody key={props.statement.id} {...props} />;
}
function StatementBody({ statement: incoming, api, onBack }: { statement: ShiftStatement; api: CommerceAdapter; onBack: () => void }) {
  const theme = useTheme(), alive = useRef(true), locked = useRef(false);
  const [statement, setStatement] = useState(incoming), [busy, setBusy] = useState(false), [error, setError] = useState(""), [confirm, setConfirm] = useState(false), [details, setDetails] = useState(false);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { setStatement(current => incoming.version > current.version ? incoming : current); }, [incoming]);
  const consistent = statementIsConsistent(statement);
  const refresh = async (request: boolean) => {
    if (locked.current) return;
    locked.current = true; setBusy(true); setError("");
    try {
      const updated = request ? await api.requestSettlement({ statementId: statement.id, version: statement.version,
        idempotencyKey: `settlement:${statement.id}:${statement.version}` }) : await api.getStatement(statement.id);
      if (updated.id !== statement.id || updated.version < statement.version || !statementIsConsistent(updated)) throw new Error("تعذر التحقق من كشف الوردية");
      if (alive.current) setStatement(updated);
    } catch (e) { if (alive.current) setError(e instanceof Error ? e.message : "تعذر تحديث كشف الوردية"); }
    finally { locked.current = false; if (alive.current) { setBusy(false); setConfirm(false); } }
  };
  const balance = statement.productBalancePiasters;
  return <CommerceFrame title="تصفية الوردية" onBack={onBack} footer={<>
    <Button mode="contained" icon="file-document-check" disabled={busy || !consistent || statement.status !== "approved"} loading={busy}
      onPress={() => setConfirm(true)}>طلب تصفية الوردية</Button>
    <Button mode="outlined" icon="refresh" disabled={busy} onPress={() => void refresh(false)}>تحديث الكشف</Button>
  </>}>
    <Text variant="titleMedium" style={styles.heading}>{statement.label}</Text>
    <Text style={styles.note}>{statement.rows.length} طلب · {({ open: "الوردية مفتوحة", under_review: "قيد المراجعة", approved: "الكشف معتمد", settled: "التسوية مؤكدة" })[statement.status]}</Text>
    {consistent && <>
      <View style={[styles.panel, { backgroundColor: theme.colors.primaryContainer }]}>
        <Text variant="titleMedium" style={styles.heading}>① فلوس المنتجات</Text>
        <Text style={styles.note}>دي فلوس اشتريت بيها للعملاء — مش أرباح</Text>
        <MoneyLine label="اشتريت من جيبك" amount={statement.ownPurchasesPiasters} />
        <MoneyLine label="حصلت كاش من العملاء" amount={statement.collectedCashPiasters} />
        <MoneyLine label={balance > 0 ? "ترجعلك من الشركة" : balance < 0 ? "تسلّمها للشركة" : "متساوية — لا ليك ولا عليك"} amount={Math.abs(balance)} prominent />
      </View>
      <View style={[styles.panel, { backgroundColor: theme.colors.secondaryContainer }]}>
        <Text variant="titleMedium" style={styles.heading}>② أرباحك من التوصيل</Text>
        <Text style={styles.note}>ده مكسبك الصافي — حساب منفصل عن فلوس المنتجات</Text>
        <MoneyLine label="أجر التوصيل" amount={statement.courierEarningsPiasters} prominent />
        <Text style={styles.note}>{statement.earningsStatus}</Text>
      </View>
      {statement.transferReference && statement.status === "settled" && <Text style={styles.note}>مرجع التسوية: {statement.transferReference}</Text>}
      <Button mode="text" icon={details ? "chevron-up" : "chevron-down"} onPress={() => setDetails(v => !v)}>{details ? "إخفاء التفاصيل" : "عرض التفاصيل"}</Button>
    </>}
    {(details || !consistent) && <>
      <MoneyLine label="إجمالي مشتريات الكشك المعتمدة" amount={statement.purchasesPiasters} />
      <MoneyLine label="حوّله التشغيل للشراء" amount={statement.operationsTransferredPiasters} />
      <MoneyLine label="تمويل أعدته للتشغيل" amount={statement.operationsReturnedPiasters} />
    <Text variant="titleMedium" style={styles.heading}>تفاصيل طلبات الوردية</Text>
    {statement.rows.length === 0 && <Text style={styles.note}>لا توجد طلبات في الكشف</Text>}
    {statement.rows.map(row => <View key={row.orderId} style={[styles.section, { borderBottomWidth: 1, borderColor: theme.colors.outlineVariant, paddingBottom: 16 }]}>
      <Text variant="titleMedium" style={styles.heading}>{row.code} · {row.mode === "kiosk" ? "AHO كشك" : "AHO مارت"}</Text>
      <Text style={styles.note}>{row.payment === "cash" ? "نقدي" : "مدفوع على التطبيق"}</Text>
      <MoneyLine label="ثمن المنتجات المعتمد" amount={row.approvedPurchasePiasters} />
      <MoneyLine label="مشتريات من مالك" amount={consistent ? Math.max(0, row.approvedPurchasePiasters - row.operationsTransferredPiasters + row.operationsReturnedPiasters) : null} />
      <MoneyLine label="تمويل التشغيل" amount={row.operationsTransferredPiasters} />
      <MoneyLine label="أُعيد للتشغيل" amount={row.operationsReturnedPiasters} />
      <MoneyLine label="حصلت من العميل" amount={row.collectedCashPiasters} />
      <MoneyLine label="أجر التوصيل المنفصل" amount={row.courierEarningsPiasters} />
    </View>)}
    </>}
    {!consistent && <Text style={[styles.error, { color: theme.colors.error }]} accessibilityRole="alert">الكشف غير متطابق؛ حدّثه أو راجع مسؤول الوردية قبل التصفية</Text>}
    {error && <Text style={[styles.error, { color: theme.colors.error }]} accessibilityRole="alert">{error}</Text>}
    <Portal><Dialog visible={confirm} onDismiss={() => setConfirm(false)}>
      <Dialog.Title style={styles.right}>إرسال طلب التصفية؟</Dialog.Title>
      <Dialog.Content><Text style={styles.note}>التحويل أو التوريد يتأكد بعد مراجعة المسؤول، مش بمجرد إرسال الطلب.</Text></Dialog.Content>
      <Dialog.Actions><Button disabled={busy} onPress={() => setConfirm(false)}>رجوع</Button><Button disabled={busy} onPress={() => void refresh(true)}>إرسال للمراجعة</Button></Dialog.Actions>
    </Dialog></Portal>
  </CommerceFrame>;
}