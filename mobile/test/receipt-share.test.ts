import { expect, test } from "bun:test";
import { prepareReceiptShare, receiptFileName } from "../src/lib/receipt-share";
test("receipt share names the actual PDF using the order number", async () => {
  const copies: [string, string][] = [];
  const uri = await prepareReceiptShare("file:///cache/random-uuid.pdf", "file:///cache/", "BBFD56D0", async (from, to) => { copies.push([from, to]); });
  expect(uri).toBe("file:///cache/AHO-Receipt-BBFD56D0.pdf");
  expect(copies).toEqual([["file:///cache/random-uuid.pdf", uri]]);
});
test("receipt names cannot escape the share directory", () => {
  expect(receiptFileName("../../123?token=private")).toBe("AHO-Receipt-123tokenprivate.pdf");
  expect(receiptFileName("")).toBe("AHO-Receipt.pdf");
});
test("failed receipt copy is not treated as a shareable file", async () => {
  await expect(prepareReceiptShare("file:///source", "file:///cache", "1", async () => { throw new Error("storage failure"); })).rejects.toThrow("storage failure");
});
