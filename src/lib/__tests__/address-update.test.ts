import { expect, it } from "vitest";
import { addressUpdateRequest } from "../../../shared/address-write";

it("web address updates use the supported PUT contract with the moved pin", () => {
  const input = { label: "المنزل", line1: "شارع الجمالية بجوار المسجد", zoneId: "zone-1", lat: 31.1812, lng: 31.8643 };
  expect(addressUpdateRequest("address-1", input)).toEqual({
    path: "/customer/addresses/address-1",
    options: { method: "PUT", body: JSON.stringify(input) },
  });
});