import type { ReactNode } from "react";
import { AlertTriangle, SearchX, Loader2 } from "lucide-react";

export function StoreCardSkeleton() {
  return (
    <div className="animate-pulse overflow-hidden rounded-3xl border border-border bg-card">
      <div className="h-40 bg-muted" />
      <div className="space-y-2 p-4">
        <div className="h-4 w-1/2 rounded bg-muted" />
        <div className="h-3 w-1/3 rounded bg-muted" />
        <div className="h-3 w-2/3 rounded bg-muted" />
      </div>
    </div>
  );
}

export function StoreCardCompactSkeleton() {
  return (
    <div className="w-56 shrink-0 animate-pulse overflow-hidden rounded-2xl border border-border bg-card">
      <div className="h-28 bg-muted" />
      <div className="space-y-2 p-3">
        <div className="h-3.5 w-2/3 rounded bg-muted" />
        <div className="h-3 w-1/2 rounded bg-muted" />
      </div>
    </div>
  );
}

export function CategoryChipSkeleton() {
  return (
    <div className="flex w-20 shrink-0 animate-pulse flex-col items-center gap-2">
      <div className="h-16 w-16 rounded-2xl bg-muted" />
      <div className="h-2.5 w-12 rounded bg-muted" />
    </div>
  );
}

export function BannerSkeleton() {
  return <div className="h-32 min-w-[85%] animate-pulse rounded-3xl bg-muted" />;
}

export function ErrorState({
  title = "تعذر تحميل البيانات",
  message,
  onRetry,
  retrying,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
  retrying?: boolean;
}) {
  return (
    <div
      role="alert"
      className="rounded-3xl border border-destructive/30 bg-destructive/5 p-6 text-center"
    >
      <AlertTriangle className="mx-auto h-7 w-7 text-destructive" />
      <p className="mt-2 text-sm font-bold text-foreground">{title}</p>
      {message && <p className="mt-1 text-xs text-muted-foreground">{message}</p>}
      {onRetry && (
        <button
          onClick={onRetry}
          disabled={retrying}
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-gradient px-5 py-2 text-xs font-black text-white shadow-brand disabled:opacity-60"
        >
          {retrying && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          إعادة المحاولة
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  message,
  action,
  icon,
}: {
  title: string;
  message?: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="rounded-3xl border border-dashed border-border p-8 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center text-muted-foreground">
        {icon ?? <SearchX className="h-8 w-8" />}
      </div>
      <p className="mt-2 text-sm font-bold text-foreground">{title}</p>
      {message && <p className="mt-1 text-xs text-muted-foreground">{message}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
