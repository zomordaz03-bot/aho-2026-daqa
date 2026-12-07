import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { addressUpdateRequest } from "../../shared/address-write";
import type { Address, Zone } from "@/lib/types";
import { zoneIdOf } from "@/lib/delivery";
import {
  coordsForZone,
  resolveZones,
  serviceZoneGroups,
} from "@/lib/zones";
import { getStoredLocation, nearestZoneId } from "@/lib/geolocation";

import { useState } from "react";
import { AddressSearch } from "@/components/AddressSearch";

interface Props {
  /** when provided, the form edits this address instead of creating a new one */
  address?: Address | null;
  onDone: (saved?: Address) => void;
  onCancel: () => void;
}

export function AddressForm({ address, onDone, onCancel }: Props) {
  const qc = useQueryClient();
  const zonesQ = useQuery({
    queryKey: ["zones"],
    queryFn: () => api<Zone[]>("/customer/zones"),
    staleTime: 10 * 60 * 1000,
  });

  const zones = resolveZones(zonesQ.data);
  const groups = serviceZoneGroups(zones);


  // موقع العميل الملتقط تلقائيًا عند فتح التطبيق (لو موجود)
  const autoGeo = getStoredLocation();

  const [form, setForm] = useState(() => {
    // عنوان جديد + عندنا موقع ملتقط → نقترح أقرب منطقة تلقائيًا
    let suggestedZone = "";
    if (!address && autoGeo) {
      suggestedZone =
        nearestZoneId(
          autoGeo.lat,
          autoGeo.lng,
          zones.map((z) => {
            const c = coordsForZone(z);
            return { _id: z._id, lat: c?.lat, lng: c?.lng };
          }),
        ) ?? "";
    }
    return {
      label: address?.label || "المنزل",
      line1: address?.line1 || "",
      line2: address?.line2 || "",
      zoneId: zoneIdOf(address?.zoneId) || suggestedZone,
    };
  });
  /** إحداثيات دقيقة لو العميل حدّد موقعه؛ غير كده بنستخدم مركز المنطقة. */
  const [pinned, setPinned] = useState<{ lat: number; lng: number } | null>(() =>
    typeof address?.lat === "number" && typeof address?.lng === "number"
      ? { lat: address.lat, lng: address.lng }
      : autoGeo
        ? { lat: autoGeo.lat, lng: autoGeo.lng }
        : null,
  );
  const [geoState, setGeoState] = useState<"idle" | "loading" | "error">("idle");

  const selectedZone = zones.find((z) => z._id === form.zoneId) ?? null;
  /** السيرفر بيرفض العنوان من غير lat/lng، فبنبعت مركز المنطقة كقيمة افتراضية. */
  const coords = pinned ?? coordsForZone(selectedZone) ?? null;

  function useMyLocation() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoState("error");
      return;
    }
    setGeoState("loading");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPinned({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGeoState("idle");
      },
      () => setGeoState("error"),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  const save = useMutation({
    mutationFn: () => {
      if (!selectedZone) throw new Error("اختار منطقة من مناطق الخدمة المتاحة");
      if (!coords) throw new Error("محتاجين نحدد موقع المنطقة — جرّب زرار «استخدم موقعي الحالي»");
      const input = { ...form, lat: coords.lat, lng: coords.lng };
      const request = address ? addressUpdateRequest(address._id, input) : null;
      const body = JSON.stringify(input);
      return address
        && request ? api<Address>(request.path, request.options)
        : api<Address>("/customer/addresses", { method: "POST", body });
    },
    onSuccess: async (saved) => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["me"] }),
        qc.invalidateQueries({ queryKey: ["addresses"] }),
      ]);
      onDone(saved);
    },
  });

  const valid = form.line1.trim().length > 2 && !!selectedZone;

  return (
    <div className="mt-3 bg-card border border-[var(--brand)]/30 rounded-2xl p-4 space-y-3">
      <p className="text-sm font-bold">{address ? "تعديل العنوان" : "عنوان توصيل جديد"}</p>
      <AddressSearch point={coords} onSelect={(result) => {
        setPinned({ lat: result.lat, lng: result.lng });
        setForm((previous) => ({ ...previous, line1: result.label }));
      }} />
      <input
        placeholder="مسمى العنوان (المنزل، العمل)"
        value={form.label}
        onChange={(e) => setForm({ ...form, label: e.target.value })}
        className="w-full h-10 rounded-xl border border-border px-3 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/40"
      />
      <select
        value={form.zoneId}
        onChange={(e) => setForm({ ...form, zoneId: e.target.value })}
        className="w-full h-10 rounded-xl border border-border px-3 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/40"
      >
        <option value="">اختر المحافظة / المنطقة</option>
        {groups.map((g) => (
              <optgroup key={g.nameAr} label={g.nameAr}>
                {g.zones.map((z) => (
                  <option key={z._id} value={z._id}>
                    {z.nameAr}
                  </option>
                ))}
              </optgroup>
            ))}
      </select>
      <p className="text-[11px] text-muted-foreground">
        {zonesQ.isPending ? "جاري تحميل مناطق الخدمة…" : zonesQ.isError ? "تعذّر تحميل مناطق الخدمة، جرّب تاني." : zones.length ? "التوصيل متاح للمناطق الموجودة في القائمة بس." : "مفيش مناطق خدمة متاحة حاليًا."}
      </p>


      <input
        placeholder="العنوان بالتفصيل (شارع، مبنى، شقة)"
        value={form.line1}
        onChange={(e) => setForm({ ...form, line1: e.target.value })}
        className="w-full h-10 rounded-xl border border-border px-3 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/40"
      />
      <input
        placeholder="علامة مميزة (اختياري)"
        value={form.line2}
        onChange={(e) => setForm({ ...form, line2: e.target.value })}
        className="w-full h-10 rounded-xl border border-border px-3 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/40"
      />
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={useMyLocation}
          disabled={geoState === "loading"}
          className="h-9 px-3 rounded-xl border border-[var(--brand)]/40 text-xs font-bold text-[var(--brand)] bg-background disabled:opacity-50"
        >
          {geoState === "loading" ? "جاري تحديد الموقع..." : "استخدم موقعي الحالي"}
        </button>
        <span className="text-[11px] text-muted-foreground">
          {pinned
            ? "تم تحديد موقعك بدقة ✓"
            : coords
              ? "هنستخدم مركز المنطقة المختارة"
              : "اختر المنطقة الأول"}
        </span>
      </div>
      {geoState === "error" && (
        <p className="text-[11px] text-destructive">
          مش قادرين نوصل لموقعك — فعّل صلاحية الموقع أو كمّل بمركز المنطقة.
        </p>
      )}
      {save.isError && (
        <p className="text-xs text-destructive">
          {(save.error as Error)?.message || "تعذر حفظ العنوان"}
        </p>
      )}
      <div className="flex gap-2">
        <button
          onClick={() => save.mutate()}
          disabled={!valid || save.isPending}
          className="flex-1 h-10 rounded-xl bg-[var(--brand)] text-white text-sm font-bold shadow-brand disabled:opacity-50"
        >
          {save.isPending ? "جاري الحفظ..." : "حفظ العنوان"}
        </button>
        <button
          onClick={onCancel}
          className="h-10 px-4 rounded-xl border border-border text-sm font-bold bg-background"
        >
          إلغاء
        </button>
      </div>
    </div>
  );
}
