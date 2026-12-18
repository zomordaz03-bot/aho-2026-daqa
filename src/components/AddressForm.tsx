import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { addressUpdateRequest } from "../../shared/address-write";
import type { Address, Zone } from "@/lib/types";
import { zoneIdOf } from "@/lib/delivery";
import {
  resolveZones,
  serviceZoneGroups,
} from "@/lib/zones";
import { getStoredLocation, storeLocation } from "@/lib/geolocation";
import { zoneAtPoint, addressCoverageError } from "../../shared/service-coverage";

import { useState } from "react";
import { AddressSearch } from "@/components/AddressSearch";
import { ZoneMap } from "@/components/ZoneMap";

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
    // Suggest only a server-defined area that contains the actual point.
    let suggestedZone = "";
    if (!address && autoGeo) {
      suggestedZone = zoneAtPoint(autoGeo, zones)?._id ?? "";
    }
    return {
      label: address?.label || "",
      line1: address?.line1 || "",
      line2: address?.line2 || "",
      zoneId: zoneIdOf(address?.zoneId) || suggestedZone,
    };
  });
  /** A real pin is required; selecting an area must not invent coordinates. */
  const [pinned, setPinned] = useState<{ lat: number; lng: number } | null>(() =>
    typeof address?.lat === "number" && typeof address?.lng === "number"
      ? { lat: address.lat, lng: address.lng }
      : !address && autoGeo
        ? { lat: autoGeo.lat, lng: autoGeo.lng }
        : null,
  );
  const [geoState, setGeoState] = useState<"idle" | "loading" | "error">("idle");

  const selectedZone = zones.find((z) => z._id === form.zoneId) ?? null;
  const coords = pinned;

  function applyPoint(point: { lat: number; lng: number }, line1?: string) {
    setPinned(point);
    const zone = zoneAtPoint(point, zones);
    setForm((previous) => ({ ...previous, zoneId: zone?._id ?? "", ...(line1 ? { line1 } : {}) }));
  }

  function useMyLocation() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoState("error");
      return;
    }
    setGeoState("loading");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const point = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        storeLocation(point.lat, point.lng);
        applyPoint(point);
        setGeoState("idle");
      },
      () => setGeoState("error"),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  }

  const save = useMutation({
    mutationFn: async () => {
      if (!selectedZone) throw new Error("اختار منطقة من مناطق الخدمة المتاحة");
      if (!coords) throw new Error("محتاجين نحدد موقع المنطقة — جرّب زرار «استخدم موقعي الحالي»");
      const fresh = resolveZones(await api<Zone[]>("/customer/zones"));
      const issue = addressCoverageError(form.zoneId, coords, fresh);
      if (issue) throw new Error(issue);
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

  const valid = form.line1.trim().length > 2 && !!selectedZone && !!coords && !addressCoverageError(form.zoneId, coords, zones);

  return (
    <div className="mt-3 bg-card border border-[var(--brand)]/30 rounded-2xl p-4 space-y-3">
      <p className="text-sm font-bold">{address ? "تعديل العنوان" : "عنوان توصيل جديد"}</p>
      <AddressSearch point={coords} onSelect={(result) => {
        applyPoint({ lat: result.lat, lng: result.lng }, result.label);
      }} />
      <ZoneMap zones={zones} value={pinned} onPick={(point) => applyPoint(point)} />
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
            : "حدد موقع العنوان الأول"}
        </span>
      </div>
      {geoState === "error" && (
        <p className="text-[11px] text-destructive">
          مش قادرين نوصل لموقعك — فعّل صلاحية الموقع أو ابحث عن مكان العنوان.
        </p>
      )}
      {pinned && !zoneAtPoint(pinned, zones) && !zonesQ.isPending && (
        <p className="text-xs text-destructive">الموقع الحالي خارج مناطق الخدمة المتاحة. مش هنختار منطقة تانية بدل موقعك.</p>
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
