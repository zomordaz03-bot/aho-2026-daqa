import { Image, type ImageContentFit, type ImageStyle } from "expo-image";
import { memo, useState } from "react";
import type { StyleProp } from "react-native";
import { clearImageUrl } from "@/lib/image-quality";

/**
 * One image primitive for the whole app.
 *
 * - memory + disk cache so revisiting a screen never re-downloads a cover
 * - `recyclingKey` prevents the wrong picture flashing while lists recycle rows
 * - full-detail decoding without an intentionally blurred loading image
 * - a single fallback URL so a broken store logo never renders a blank card
 */

export type AppImageProps = {
  uri?: string | null;
  fallback?: string;
  bundledFallback?: number;
  style?: StyleProp<ImageStyle>;
  contentFit?: ImageContentFit;
  /** Above-the-fold hero images should pass "high". */
  priority?: "low" | "normal" | "high";
  transition?: number;
  recyclingKey?: string;
  accessibilityLabel?: string;
  /** Decorative images stay out of the screen-reader tree. */
  decorative?: boolean;
};

function AppImageBase({
  uri,
  fallback,
  bundledFallback,
  style,
  contentFit = "cover",
  priority = "normal",
  transition = 180,
  recyclingKey,
  accessibilityLabel,
  decorative,
}: AppImageProps) {
  // A broken link (404, blocked host) switches to the fallback instead of a blank box.
  const [failed, setFailed] = useState<string | null>(null);
  const source = uri && failed !== uri ? uri : bundledFallback ? undefined : fallback;
  return (
    <Image
      source={source ? { uri: clearImageUrl(source) } : bundledFallback}
      onError={() => {
        if (uri && source === uri && (fallback || bundledFallback)) setFailed(uri);
      }}
      allowDownscaling={false}
      decodeFormat="argb"
      style={style}
      contentFit={contentFit}
      transition={transition}
      priority={priority}
      cachePolicy="memory-disk"
      recyclingKey={recyclingKey ?? source ?? undefined}
      accessible={!decorative}
      accessibilityRole={decorative ? "none" : "image"}
      accessibilityLabel={decorative ? undefined : accessibilityLabel}
      accessibilityElementsHidden={decorative}
      importantForAccessibility={decorative ? "no-hide-descendants" : "auto"}
    />
  );
}

export const AppImage = memo(AppImageBase);
