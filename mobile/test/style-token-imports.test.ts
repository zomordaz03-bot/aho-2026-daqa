import { expect, test } from "bun:test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

// A style token used without its import crashes the screen at load (e.g. "Property 'shadow' doesn't exist").
const TOKENS = ["shadow", "elevation", "radii", "space", "typeScale", "iconSize"];

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return name === "node_modules" ? [] : files(p);
    return /\.tsx?$/.test(name) ? [p] : [];
  });
}

test("every screen imports or defines the style tokens it uses", () => {
  const missing: string[] = [];
  for (const file of [...files("app"), ...files("src")]) {
    const code = readFileSync(file, "utf8").replace(/\.\.\./g, " ");
    for (const token of TOKENS) {
      if (!new RegExp(`(?<![\\w.])${token}\\.\\w`).test(code)) continue;
      const declared =
        new RegExp(`import[^;]*\\b${token}\\b[^;]*from`).test(code) ||
        new RegExp(`\\b(const|let|var|function)\\s+${token}\\b`).test(code) ||
        new RegExp(`[({,]\\s*${token}\\s*[,)}:=]`).test(code);
      if (!declared) missing.push(`${file}: ${token}`);
    }
  }
  expect(missing).toEqual([]);
});
