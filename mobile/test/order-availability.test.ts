import { expect, test } from "bun:test";
import { orderAvailabilityReason, orderAvailabilityError, requireFreshOrderQuote } from "../../shared/order-availability";

test("a server region rejection blocks confirmation before order creation", () => {
  expect(orderAvailabilityReason({ required: true, fetching: false, verified: false, error: new Error("منطقة المتجر غير متاحة") })).not.toBeNull();
});
test("checking availability blocks even when an old quote exists", () => {
  expect(orderAvailabilityReason({ required: true, fetching: true, verified: true, error: null })).not.toBeNull();
});
test("successful quote permits ordering regardless of customer/store zone IDs", () => {
  expect(orderAvailabilityReason({ required: true, fetching: false, verified: true, error: null })).toBeNull();
});
test("network failure never permits sending an unverified order", () => {
  expect(orderAvailabilityReason({ required: true, fetching: false, verified: false, error: new Error("offline") })).not.toBeNull();
});
test("permission errors are not falsely classified as delivery coverage", () => {
  expect(orderAvailabilityError(new Error("ليس لديك صلاحية لتنفيذ هذا الإجراء"))).toBe("ليس لديك صلاحية لتنفيذ هذا الإجراء");
});
test("prescription-only workflow keeps its human-review contract without item quote", () => {
  expect(orderAvailabilityReason({ required: false, fetching: false, verified: false, error: null })).toBeNull();
});
test("a missing quote blocks confirmation", () => {
  expect(orderAvailabilityReason({ required: true, fetching: false, verified: false, error: null })).not.toBeNull();
});

test("rejection during the final recheck never reaches the order write", async () => {
  let orderWrites = 0;
  const submit = async () => {
    await requireFreshOrderQuote(async () => ({ data: { unavailableItems: [] }, error: new Error("منطقة المتجر غير متاحة") }));
    orderWrites += 1;
  };
  await expect(submit()).rejects.toThrow();
  expect(orderWrites).toBe(0);
});
test("retry after server repair permits exactly one write", async () => {
  let orderWrites = 0;
  let rejected = true;
  const submit = async () => {
    await requireFreshOrderQuote(async () => ({ data: { unavailableItems: [] }, error: rejected ? new Error("منطقة المتجر غير متاحة") : null }));
    orderWrites += 1;
  };
  await expect(submit()).rejects.toThrow();
  rejected = false;
  await submit();
  expect(orderWrites).toBe(1);
});
test("products becoming unavailable at the last recheck block submission", async () => {
  await expect(requireFreshOrderQuote(async () => ({ data: { unavailableItems: [{ productId: "p1" }] }, error: null }))).rejects.toThrow();
});