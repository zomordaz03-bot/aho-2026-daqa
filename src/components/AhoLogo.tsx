export function AhoLogo({ size = 48, showText = true }: { size?: number; showText?: boolean }) {
  return (
    <div className="flex items-center gap-2" dir="ltr">
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="AHO"
      >
        {/* speed lines */}
        <path d="M2 30 H14" stroke="var(--brand)" strokeWidth="3" strokeLinecap="round" />
        <path d="M4 38 H12" stroke="var(--brand)" strokeWidth="3" strokeLinecap="round" />
        {/* house */}
        <path
          d="M16 32 L34 16 L52 32 V52 H16 Z"
          fill="var(--brand)"
        />
        {/* box */}
        <rect x="24" y="32" width="20" height="18" rx="2" fill="var(--brand-accent)" />
        <path d="M34 32 V50" stroke="var(--brand)" strokeWidth="1.5" />
        <path d="M24 40 H44" stroke="var(--brand)" strokeWidth="1.5" opacity="0.6" />
      </svg>
      {showText && (
        <div className="flex flex-col leading-none">
          <span className="text-2xl font-extrabold text-[var(--brand)] tracking-tight">
            AHO
          </span>
          <span className="text-[9px] font-semibold tracking-[0.15em] text-[var(--brand-accent)]">
            ALL HOME ORDER
          </span>
        </div>
      )}
    </div>
  );
}
