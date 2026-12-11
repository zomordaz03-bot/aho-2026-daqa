import { expect, mock, test } from "bun:test";
const shared: string[] = [];
const copies: { from: string; to: string }[] = [];
mock.module("expo-print", () => ({ printToFileAsync: async () => ({ uri: "file:///cache/7befaa9b-random.pdf" }), printAsync: async () => {} }));
mock.module("expo-sharing", () => ({ isAvailableAsync: async () => true, shareAsync: async (uri: string) => { shared.push(uri); } }));
mock.module("expo-file-system", () => ({ cacheDirectory: "file:///cache/", copyAsync: async (paths: { from: string; to: string }) => { copies.push(paths); } }));
const { shareReceiptPdf } = await import("../src/lib/receipt");
test("native receipt flow shares the renamed PDF rather than the printer UUID", async () => {
  const uri = await shareReceiptPdf("<html><body>AHO</body></html>", "BBFD56D0");
  expect(uri).toBe("file:///cache/AHO-Receipt-BBFD56D0.pdf");
  expect(copies).toEqual([{ from: "file:///cache/7befaa9b-random.pdf", to: uri }]);
  expect(shared).toEqual([uri]);
});
