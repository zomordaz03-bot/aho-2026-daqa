import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { validatePhone } from "../src/lib/validation";

const root = join(import.meta.dir, "..");

test("registration accepts only the Egyptian prefixes the backend accepts", () => {
  for (const ok of ["01012345678", "01112345678", "01212345678", "01512345678", "+201012345678"]) expect(validatePhone(ok)).toBeNull();
  for (const bad of ["01312345678", "01412345678", "0101234567", "02012345678"]) expect(validatePhone(bad)).not.toBeNull();
  expect(readFileSync(join(root, "app/(auth)/register.tsx"), "utf8")).toContain("validatePhone(p)");
});

test("home screen imports every style token it uses at module load", () => {
  const home = readFileSync(join(root, "app/(tabs)/home.tsx"), "utf8");
  expect(home).toMatch(/import \{[^}]*\bshadow\b[^}]*\} from "@\/lib\/theme"/);
  expect(home).toMatch(/import \{[^}]*\bBRAND_ON\b[^}]*\} from "@\/lib\/theme"/);
});
