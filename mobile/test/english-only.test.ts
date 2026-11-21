import { expect, test } from "bun:test";
import { readFileSync } from "fs";
import { Glob } from "bun";
import ts from "typescript";
import { ARABIC_LETTER, tr, trHtml } from "../src/lib/translate-core";
import { registerNames } from "../src/lib/names";

const root = `${import.meta.dir}/..`;
const SKIP = new Set(["src/lib/en-dict.ts", "src/lib/en-templates.ts", "src/lib/egypt-governorates.ts"]);

// Strings that are data, not UI copy (search matching, server field names, Arabic-only helpers).
const DATA_FILES = [/egypt-governorates/, /zones\.ts$/, /service-coverage/, /^test\//, /categories\.ts$/];

function collect() {
  const out: string[] = [];
  for (const pattern of ["app/**/*.tsx", "app/**/*.ts", "src/**/*.tsx", "src/**/*.ts"]) {
    for (const f of new Glob(pattern).scanSync(root)) {
      if (SKIP.has(f) || DATA_FILES.some((r) => r.test(f))) continue;
      const src = readFileSync(`${root}/${f}`, "utf8");
      const sf = ts.createSourceFile(f, src, ts.ScriptTarget.Latest, true, f.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
      const visit = (n: ts.Node) => {
        if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isJsxText(n)) {
          if (ARABIC_LETTER.test(n.text) && !n.text.includes("<")) out.push(n.text);
        } else if (ts.isTemplateExpression(n)) {
          let full = n.head.text;
          n.templateSpans.forEach((s) => (full += "7" + s.literal.text));
          if (ARABIC_LETTER.test(full) && !full.includes("<")) out.push(full);
        }
        // Regex literals and import paths are never shown.
        if (ts.isRegularExpressionLiteral(n) || ts.isImportDeclaration(n)) return;
        ts.forEachChild(n, visit);
      };
      visit(sf);
    }
  }
  return out;
}

test("every Arabic UI text in the app has an English version", () => {
  const leftovers = collect()
    .map((s) => [s, tr(s, "en")] as const)
    .filter(([, en]) => ARABIC_LETTER.test(en));
  expect(leftovers.slice(0, 20)).toEqual([]);
});

test("English mode converts Arabic money, digits and punctuation", () => {
  expect(tr("٤٥٫٥٠ ج.م", "en")).toBe("45.50 EGP");
  expect(tr("3 قطعة · 2 متجر", "en")).toBe("3 pcs · 2 stores");
});

test("Arabic mode keeps Arabic text unchanged", () => {
  expect(tr("السلة", "ar")).toBe("السلة");
});

test("server area names show their English name", () => {
  registerNames([["مدينة نصر", "Nasr City"]]);
  expect(tr("مدينة نصر", "en")).toBe("Nasr City");
  expect(tr("القاهرة", "en")).toBe("Cairo");
});

test("receipt PDF is fully English in English mode", () => {
  const html = '<html dir="rtl" lang="ar"><body><h2>تفاصيل الحساب</h2><div>٤٥ ج.م للقطعة</div></body></html>';
  const out = trHtml(html, "en");
  expect(out).toContain('dir="ltr"');
  expect(ARABIC_LETTER.test(out)).toBe(false);
});
