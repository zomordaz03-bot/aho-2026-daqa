import { useEffect, useRef, useState } from "react";
import type { AddressSuggestion } from "./address-search";

export type AddressSearch = (query: string, point: { lat: number; lng: number } | null, signal: AbortSignal) => Promise<AddressSuggestion[]>;

/** Cancel and invalidate on each keystroke, selection and unmount. No private disk cache. */
export function useAddressSearch(search: AddressSearch, point: { lat: number; lng: number } | null) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<AddressSuggestion[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [retry, setRetry] = useState(0);
  const sequence = useRef(0);
  const controller = useRef<AbortController | null>(null);
  const pointRef = useRef(point);
  pointRef.current = point;
  function changeQuery(value: string) {
    sequence.current++;
    controller.current?.abort();
    setResults([]);
    setStatus("idle");
    setQuery(value);
  }
  useEffect(() => {
    if (query.trim().length < 3) return;
    const seq = ++sequence.current;
    const abort = new AbortController();
    controller.current = abort;
    setStatus("loading");
    const timer = setTimeout(() => {
      search(query, pointRef.current, abort.signal).then((rows) => {
        if (seq !== sequence.current || abort.signal.aborted) return;
        setResults(rows); setStatus("ready");
      }).catch(() => {
        if (seq === sequence.current && !abort.signal.aborted) setStatus("error");
      });
    }, 400);
    return () => { clearTimeout(timer); abort.abort(); };
  }, [query, retry, search]);
  return { query, changeQuery, results, status, retry: () => setRetry((n) => n + 1) };
}