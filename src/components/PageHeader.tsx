import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

export function PageHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <header className="sticky top-0 z-20 mb-4 flex items-center gap-3 border-b border-border bg-card/95 px-5 py-4 backdrop-blur">
      <Link
        to="/profile"
        className="flex h-9 w-9 items-center justify-center rounded-full bg-muted"
        aria-label="رجوع"
      >
        <ArrowLeft className="h-4 w-4 rotate-180" />
      </Link>
      <div>
        <h1 className="text-lg font-extrabold leading-tight">{title}</h1>
        {subtitle && (
          <p className="text-[11px] font-semibold text-muted-foreground">
            {subtitle}
          </p>
        )}
      </div>
    </header>
  );
}
