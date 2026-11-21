import React, { useSyncExternalStore } from "react";
import { Alert, Share, Text, TextInput } from "react-native";
import { EN } from "./en-dict";
import { EN_TEMPLATES } from "./en-templates";
import { englishName, onNamesChange } from "./names";
import { getLanguage, subscribePrefs, type Language } from "./prefs";

const ARABIC = /[\u0600-\u06FF]/;
/** Arabic letters only (punctuation and digits are converted separately). */
export const ARABIC_LETTER = /[\u0621-\u064A]/;

const norm = (s: string) => s.replace(/\s+/g, " ").trim();

// Whitespace-insensitive dictionary so multi-line JSX text still matches.
const DICT = new Map<string, string>();
for (const [k, v] of Object.entries(EN)) DICT.set(norm(k), v);

export { registerNames } from "./names";

type Pattern = { re: RegExp; en: string; weight: number };
const PATTERNS: Pattern[] = Object.entries(EN_TEMPLATES)
  .map(([ar, en]) => {
    const parts = norm(ar).split(/\{(\d+)\}/);
    let src = "^";
    const order: number[] = [];
    parts.forEach((p, i) => {
      if (i % 2) {
        order.push(Number(p));
        src += "(.+?)";
      } else {
        src += p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s*");
      }
    });
    src += "$";
    const en2 = en.replace(/\{(\d+)\}/g, (_, n) => `{${order.indexOf(Number(n))}}`);
    return { re: new RegExp(src, "s"), en: en2, weight: parts.filter((_, i) => i % 2 === 0).join("").length };
  })
  .sort((a, b) => b.weight - a.weight);

const lookup = (s: string) => {
  const k = norm(s);
  return DICT.get(k) ?? englishName(k);
};

// Runs of Arabic words separated by spaces; numbers, Latin text and symbols break a run.
const ARABIC_RUN = /[\u0621-\u064A\u064B-\u065F\u0670\u0640]+(?:[ \u00A0]+[\u0621-\u064A\u064B-\u065F\u0670\u0640]+)*/g;

/** Converts Arabic digits, currency and punctuation to their English forms. */
function latinise(s: string) {
  return s
    .replace(/ج\.م/g, "EGP")
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/٫/g, ".")
    .replace(/٬/g, ",")
    .replace(/،/g, ",")
    .replace(/؛/g, ";")
    .replace(/؟/g, "?")
    .replace(/[«»]/g, '"')
    .replace(/\u061C|\u200F/g, "");
}

function translateRuns(s: string) {
  return s.replace(ARABIC_RUN, (run) => {
    const hit = lookup(run);
    if (hit) return hit;
    // Try the longest known prefix, then translate the remainder.
    const words = run.split(/[ \u00A0]+/);
    for (let n = words.length - 1; n > 0; n--) {
      const head = lookup(words.slice(0, n).join(" "));
      if (head) return `${head} ${translateRuns(words.slice(n).join(" "))}`;
    }
    return run;
  });
}

const cache = new Map<string, string>();
onNamesChange(() => cache.clear());

function translate(s: string): string {
  const exact = lookup(s);
  if (exact) return s.replace(s.trim(), exact);
  const k = norm(s);
  for (const p of PATTERNS) {
    const m = p.re.exec(k);
    if (m) return p.en.replace(/\{(\d+)\}/g, (_, i) => translate(m[Number(i) + 1] ?? ""));
  }
  return latinise(translateRuns(latinise(s.replace(/ج\.م/g, "EGP"))));
}

/** Translates one Arabic UI string to English when the app language is English. */
export function tr(s: string, lang: Language = getLanguage()): string {
  if (lang !== "en" || typeof s !== "string" || !ARABIC.test(s)) return s;
  const hit = cache.get(s);
  if (hit !== undefined) return hit;
  const out = translate(s);
  if (cache.size > 3000) cache.clear();
  cache.set(s, out);
  return out;
}

/** Translates the visible text of an HTML document (used for the PDF receipt). */
export function trHtml(html: string, lang: Language = getLanguage()): string {
  if (lang !== "en") return html;
  return html
    .replace('dir="rtl" lang="ar"', 'dir="ltr" lang="en"')
    .replace(/>([^<>]+)</g, (_, text: string) => `>${tr(text, lang)}<`);
}

function trChildren(children: React.ReactNode, lang: Language): React.ReactNode {
  if (typeof children === "string") return tr(children, lang);
  if (Array.isArray(children)) {
    // Join adjacent text pieces so "3 " + "قطعة" style strings translate as one phrase.
    if (children.every((c) => typeof c === "string" || typeof c === "number")) {
      const joined = children.join("");
      const t = tr(joined, lang);
      if (t !== joined) return t;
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
