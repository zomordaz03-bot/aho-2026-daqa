import React, { useSyncExternalStore } from "react";
import { Text, TextInput } from "react-native";
import { EN } from "./en-dict";
import { getLanguage, subscribePrefs } from "./prefs";

const ARABIC = /[\u0600-\u06FF]/;

/** Translates one Arabic UI string to English when the app language is English. */
export function tr(s: string, lang = getLanguage()): string {
  if (lang !== "en" || !ARABIC.test(s)) return s;
  const key = s.trim();
  const hit = EN[key];
  if (hit) return s.replace(key, hit);
  return s;
}

function trChildren(children: React.ReactNode, lang: string): React.ReactNode {
  if (typeof children === "string") return tr(children, lang as "ar" | "en");
  if (Array.isArray(children)) {
    // Join adjacent text pieces so "Hello " + "world" style strings still match.
    if (children.every((c) => typeof c === "string" || typeof c === "number")) {
      const joined = children.join("");
      const t = tr(joined, lang as "ar" | "en");
      if (t !== joined) return t;
    }
    return children.map((c) => (typeof c === "string" ? tr(c, lang as "ar" | "en") : c));
  }
  return children;
}

/**
 * Makes every Text/TextInput in the app re-render instantly in the chosen
 * language (no restart needed): hardcoded Arabic strings are looked up in EN.
 */
export function installLiveTranslation() {
  const T = Text as unknown as { render?: (p: any, r: any) => any };
  if (T.render && !(T as any).__tr) {
    const orig = T.render;
    T.render = function (props: any, ref: any) {
      const lang = useSyncExternalStore(subscribePrefs, getLanguage, getLanguage);
      if (lang === "en" && props?.children != null) {
        props = { ...props, children: trChildren(props.children, lang) };
      }
      return orig(props, ref);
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
      return orig(props, ref);
    };
    (I as any).__tr = true;
  }
}
