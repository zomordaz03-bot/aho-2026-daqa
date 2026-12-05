import { expect, test } from "bun:test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { storage } from "../src/lib/storage";

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

// A missing method crashed the group order screen with "undefined is not a function".
test("every storage method the app calls exists on the account storage", () => {
  const available = new Set(Object.keys(storage));
  const missing: string[] = [];
  for (const file of [...files(join(import.meta.dir, "../src")), ...files(join(import.meta.dir, "../app"))]) {
    const source = readFileSync(file, "utf8");
    if (!/from ["'][^"']*\/storage["']/.test(source)) continue;
    for (const [, method] of source.matchAll(/\bstorage\.(\w+)\(/g)) {
      if (!available.has(method)) missing.push(`${file}: storage.${method}`);
    }
  }
  expect(missing).toEqual([]);
});
