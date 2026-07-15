import logoUrl from "@/assets/aho-logo.svg";

export function AhoLogo({ size = 48, showText = true }: { size?: number; showText?: boolean }) {
  // The uploaded SVG already includes the AHO wordmark and slogan.
  // When showText is false, we render a compact square crop by constraining height.
  const height = size;
  return (
    <img
      src={logoUrl}
      alt="AHO - All Home Order"
      style={{ height, width: "auto" }}
      className={showText ? "" : "object-contain"}
    />
  );
}
