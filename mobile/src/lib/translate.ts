import React, { useSyncExternalStore } from "react";
import { Alert, Share, StyleSheet, Text, TextInput } from "react-native";
import { cairoFace } from "./typography";
import { getLanguage, subscribePrefs, type Language } from "./prefs";
import { ARABIC_LETTER, tr } from "./translate-core";

export { tr, trHtml, registerNames, ARABIC_LETTER } from "./translate-core";

function withTypography(props: any) {
  const style = StyleSheet.flatten(props?.style) ?? {};
  // Preserve icon fonts and any intentionally specified custom typeface.
  if (style.fontFamily && !style.fontFamily.startsWith("Cairo_")) return props;
  const family = style.fontWeight && style.fontWeight !== "normal"
    ? cairoFace(style.fontWeight)
    : style.fontFamily ?? cairoFace();
  return { ...props, style: [props?.style, { fontFamily: family, fontWeight: "normal", letterSpacing: 0 }] };
}

function trChildren(children: React.ReactNode, lang: Language): React.ReactNode {
  if (typeof children === "string") return tr(children, lang);
  if (Array.isArray(children)) {
    // Join adjacent text pieces so "3 " + "قطعة" style strings translate as one phrase.
    if (children.every((c) => typeof c === "string" || typeof c === "number")) {
      const joined = children.join("");
      const t = tr(joined, lang);
      if (t !== joined && !ARABIC_LETTER.test(t)) return t;
    }
    return children.map((c) => (typeof c === "string" ? tr(c, lang) : c));
  }
  return children;
}

/**
 * Makes every Text/TextInput, alert and share message in the app follow the
 * chosen language instantly (no restart): Arabic strings are looked up in EN.
 */
export function installLiveTranslation() {
  const T = Text as unknown as { render?: (p: any, r: any) => any };
  if (T.render && !(T as any).__tr) {
    const orig = T.render;
    T.render = function (props: any, ref: any) {
      const lang = useSyncExternalStore(subscribePrefs, getLanguage, getLanguage);
      if (lang === "en" && props?.children != null && props?.nativeID !== "order-chat-original") {
        props = { ...props, children: trChildren(props.children, lang) };
      }
      return orig(withTypography(props), ref);
    };
    (T as any).__tr = true;
  }
  const I = TextInput as unknown as { render?: (p: any, r: any) => any };
  if (I.render && !(I as any).__tr) {
    const orig = I.render;
    I.render = function (props: any, ref: any) {
      const lang = useSyncExternalStore(subscribePrefs, getLanguage, getLanguage);
      if (lang === "en" && typeof props?.placeholder === "string") {
        props = { ...props, placeholder: tr(props.placeholder, lang) };
      }
      return orig(withTypography(props), ref);
    };
    (I as any).__tr = true;
  }
  const A = Alert as any;
  if (!A.__tr) {
    const orig = Alert.alert.bind(Alert);
    A.alert = (title: string, message?: string, buttons?: any[], options?: any) =>
      orig(
        tr(title ?? ""),
        message != null ? tr(message) : message,
        buttons?.map((b) => (b?.text ? { ...b, text: tr(b.text) } : b)),
        options,
      );
    A.__tr = true;
  }
  const S = Share as any;
  if (!S.__tr) {
    const orig = Share.share.bind(Share);
    S.share = (content: any, options?: any) =>
      orig(
        {
          ...content,
          ...(content?.message ? { message: tr(content.message) } : {}),
          ...(content?.title ? { title: tr(content.title) } : {}),
        },
        options,
      );
    S.__tr = true;
  }
}
