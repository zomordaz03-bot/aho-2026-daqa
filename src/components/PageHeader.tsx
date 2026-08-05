import { Link, useRouter } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

export function PageHeader({
  title,
  subtitle,
  action,
  backTo = "/profile",
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  backTo?: "/profile" | "/home";
}) {
  const router = useRouter();
  const canGoBack = typeof window !== "undefined" && window.history.length > 1;

  return (
    <header className="sticky top-0 z-20 mb-4 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-b border-border bg-card/95 px-5 py-4 backdrop-blur">
      {canGoBack ? (
        <button
          type="button"
          onClick={() => router.history.back()}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted"
          aria-label="رجوع"
        >
          <ArrowLeft className="h-4 w-4 rotate-180" />
        </button>
      ) : (
        <Link
          to={backTo}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted"
          aria-label="رجوع"
        >
          <ArrowLeft className="h-4 w-4 rotate-180" />
        </Link>
      )}
      <div className="min-w-0">
        <h1 className="truncate text-lg font-extrabold leading-tight">{title}</h1>
        {subtitle && (
          <p className="truncate text-[11px] font-semibold text-muted-foreground">
            {subtitle}
          </p>
        )}
      </div>
      <div className="shrink-0">{action}</div>
    </header>
  );
}
