import { Search, MapPin, X, Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { searchAddresses } from "@/lib/maps";
import { useAddressSearch } from "../../shared/use-address-search";
import type { AddressSuggestion } from "../../shared/address-search";

export function AddressSearch({ point, onSelect }: { point: { lat: number; lng: number } | null; onSelect: (result: AddressSuggestion) => void }) {
  const search = useAddressSearch(searchAddresses, point);
  return <div className="space-y-2" dir="rtl">
    <div className="flex items-center gap-2 rounded-lg border border-input bg-background px-3">
      <Search className="size-4 shrink-0 text-muted-foreground" />
      <input aria-label="ابحث عن شارع أو مكان" placeholder="ابحث عن شارع أو مكان" value={search.query} onChange={(e) => search.changeQuery(e.target.value)} className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none" autoComplete="off" maxLength={160} />
      {search.status === "loading" && <Loader2 aria-label="جاري البحث" className="size-4 animate-spin text-primary" />}
      {search.query && <Button type="button" variant="ghost" size="icon" aria-label="مسح البحث" title="مسح البحث" onClick={() => search.changeQuery("")}><X /></Button>}
    </div>
    {search.results.length > 0 && <div role="list" aria-label="الأماكن المقترحة" className="max-h-60 overflow-y-auto divide-y divide-border rounded-lg border border-border bg-background">
      {search.results.map((result) => <Button key={result.id} type="button" variant="ghost" className="h-auto min-h-12 w-full justify-start whitespace-normal rounded-none px-3 py-3 text-right" onClick={() => { search.changeQuery(""); onSelect(result); }}><MapPin className="text-primary" /><span className="min-w-0 break-words">{result.label}</span></Button>)}
    </div>}
    <div role="status" className="text-xs text-muted-foreground">
      {search.status === "ready" && !search.results.length && "مفيش نتائج، جرّب اسم شارع أو مكان تاني"}
      {search.status === "error" && <div className="flex items-center justify-between gap-2"><span>تعذر البحث عن المكان</span><Button type="button" size="sm" variant="ghost" onClick={search.retry}><RotateCcw />إعادة المحاولة</Button></div>}
    </div>
  </div>;
}