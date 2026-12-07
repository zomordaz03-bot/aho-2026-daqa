import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import type { Address, Zone } from "@/lib/types";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { AddressForm } from "@/components/AddressForm";
import { EmptyState, ErrorState } from "@/components/Skeletons";
import { resolveZones } from "@/lib/zones";
import { MapPin, Plus, Pencil, Trash2, Loader2, Star } from "lucide-react";

export const Route = createFileRoute("/_app/addresses")({
  head: () => ({
    meta: [
      { title: "عناوين التوصيل — AHO" },
      {
        name: "description",
        content: "أضف وعدّل عناوين التوصيل الخاصة بك داخل مناطق خدمة AHO المتاحة.",
      },
      { property: "og:title", content: "عناوين التوصيل — AHO" },
      { property: "og:description", content: "إدارة عناوينك المحفوظة لتوصيل أسرع وأدق." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AddressesPage,
});

function zoneName(z: Address["zoneId"], zones: Zone[]): string {
  if (typeof z === "object" && z) return z.nameAr;
  return zones.find((x) => x._id === z)?.nameAr ?? "منطقة العنوان";
}

function AddressesPage() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Address | null>(null);
  const [adding, setAdding] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Address | null>(null);

  const zonesQ = useQuery({
    queryKey: ["zones"],
    queryFn: () => api<Zone[]>("/customer/zones"),
    staleTime: 10 * 60 * 1000,
    retry: false,
  });
  const zones = resolveZones(zonesQ.data);

  const meQ = useQuery({
    queryKey: ["me"],
    queryFn: () => api<{ addresses?: Address[] }>("/auth/me"),
  });
  const list = meQ.data?.addresses ?? [];

  const remove = useMutation({
    mutationFn: (id: string) => api(`/customer/addresses/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      setConfirmDelete(null);
      toast.success("تم حذف العنوان");
      void qc.invalidateQueries({ queryKey: ["me"] });
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "تعذر حذف العنوان"),
  });

  const setDefault = useMutation({
    mutationFn: (id: string) =>
      api(`/customer/addresses/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ isDefault: true }),
      }),
    onSuccess: () => {
      toast.success("تم تعيين العنوان الافتراضي");
      void qc.invalidateQueries({ queryKey: ["me"] });
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "تعذر التحديث"),
  });

  const done = () => {
    setAdding(false);
    setEditing(null);
    void qc.invalidateQueries({ queryKey: ["me"] });
  };

  return (
    <div className="pb-10">
      <AlertDialog open={Boolean(confirmDelete)} onOpenChange={(open) => { if (!open) setConfirmDelete(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف العنوان</AlertDialogTitle>
            <AlertDialogDescription>متأكد إنك عايز تحذف «{confirmDelete?.label || confirmDelete?.line1}»؟</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>تراجع</AlertDialogCancel>
            <Button variant="destructive" disabled={remove.isPending} onClick={() => { if (confirmDelete) remove.mutate(confirmDelete._id); }}>
              {remove.isPending && <Loader2 className="h-4 w-4 animate-spin" />} حذف
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <PageHeader
        title="عناوين التوصيل"
        subtitle="التوصيل داخل مناطق الخدمة المتاحة"
        action={
          <button
            onClick={() => {
              setEditing(null);
              setAdding(true);
            }}
            className="flex items-center gap-1 rounded-full bg-brand-gradient px-3 py-2 text-[11px] font-black text-white shadow-brand"
          >
            <Plus className="h-3.5 w-3.5" /> جديد
          </button>
        }
      />

      <div className="px-5">
        {(adding || editing) && (
          <div className="mb-4 rounded-3xl border border-border bg-card p-4">
            <AddressForm
              address={editing ?? undefined}
              onDone={done}
              onCancel={() => {
                setAdding(false);
                setEditing(null);
              }}
            />
          </div>
        )}

        {meQ.isLoading && (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-24 animate-pulse rounded-3xl bg-muted" />
            ))}
          </div>
        )}

        {meQ.isError && (
          <ErrorState
            title="تعذر تحميل العناوين"
            message={meQ.error instanceof ApiError ? meQ.error.message : undefined}
            retrying={meQ.isFetching}
            onRetry={() => meQ.refetch()}
          />
        )}

        {!meQ.isLoading && !meQ.isError && list.length === 0 && !adding && (
          <EmptyState
            icon={<MapPin className="h-7 w-7 text-[var(--brand)]" />}
            title="مفيش عناوين محفوظة"
            message="ضيف عنوانك عشان نوصّلك بسرعة."
            action={
              <button
                onClick={() => setAdding(true)}
                className="rounded-full bg-brand-gradient px-5 py-2 text-xs font-black text-white shadow-brand"
              >
                أضف عنوان
              </button>
            }
          />
        )}

        <ul className="space-y-3">
          {list.map((a) => (
            <li key={a._id} className="rounded-3xl border border-border bg-card p-4 shadow-sm">
              <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--brand)]/10">
                  <MapPin className="h-5 w-5 text-[var(--brand)]" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-black">{a.label || "عنوان"}</p>
                    {a.isDefault && (
                      <span className="rounded-full bg-[var(--brand-accent)]/15 px-2 py-0.5 text-[10px] font-black text-[var(--brand-accent)]">
                        افتراضي
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">{a.line1}</p>
                  {a.line2 && <p className="text-xs text-muted-foreground">{a.line2}</p>}
                  <p className="mt-1 text-[11px] font-bold text-muted-foreground">
                    {zoneName(a.zoneId, zones)}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col gap-1.5">
                  <button
                    aria-label="تعديل"
                    onClick={() => {
                      setAdding(false);
                      setEditing(a);
                    }}
                    className="rounded-full bg-muted p-2"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    aria-label="حذف"
                    disabled={remove.isPending}
                    onClick={() => setConfirmDelete(a)}
                    className="rounded-full bg-destructive/10 p-2 text-destructive disabled:opacity-50"
                  >
                    {remove.isPending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>

              {!a.isDefault && (
                <button
                  onClick={() => setDefault.mutate(a._id)}
                  disabled={setDefault.isPending}
                  className="mt-3 flex w-full items-center justify-center gap-1 rounded-2xl border border-border py-2 text-[11px] font-black text-muted-foreground disabled:opacity-50"
                >
                  <Star className="h-3.5 w-3.5" /> تعيين كافتراضي
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
