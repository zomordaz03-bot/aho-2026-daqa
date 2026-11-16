import logoAsset from "@/assets/aho-primary-logo.png.asset.json";

type AhoLogoProps = {
  /** Maximum (design) height in px on large screens. */
  size?: number;
  /** Minimum height in px on the smallest screens. Defaults to ~72% of size. */
  minSize?: number;
  /** Disable fluid scaling and pin the logo to `size`. */
  fluid?: boolean;
  showText?: boolean;
  className?: string;
};

/**
 * Renders the AHO mark at a height that scales fluidly with the viewport
 * between `minSize` and `size`, while never exceeding the height of its
 * container (so headers keep their own layout untouched).
 */
export function AhoLogo({
  size = 48,
  minSize,
  fluid = true,
  showText = true,
  className,
}: AhoLogoProps) {
  const max = size;
  const min = Math.max(16, Math.round(minSize ?? size * 0.72));
  // Scale reference: the design size is calibrated for a 390px-wide phone.
  const vw = (max / 390) * 100;
  const height = fluid ? `clamp(${min}px, ${vw.toFixed(2)}vw, ${max}px)` : `${max}px`;

  return (
    <img
      src={logoAsset.url}
      alt="AHO - All Home Orders"
      style={{ height, width: "auto", maxHeight: "100%", maxWidth: "100%" }}
      className={[
        "block shrink-0 object-contain",
        showText ? "" : "object-contain",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
    />
  );
}
