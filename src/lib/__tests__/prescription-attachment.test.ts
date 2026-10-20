import { describe, expect, it } from "vitest";
import { prescriptionOrderFields, prescriptionRequestOnly, validatePrescriptionImage } from "../prescription-attachment";

describe("manual prescription orders", () => {
  it("sends the uploaded prescription id with the order", () => {
    expect(prescriptionOrderFields("rx-123")).toEqual({ prescriptionId: "rx-123" });
  });
  it("ordinary orders do not receive an attachment", () => {
    expect(prescriptionOrderFields()).toEqual({});
  });
  it("allows a manual prescription request without inventing medicine lines", () => {
    expect(prescriptionRequestOnly(0, { image: "photo" })).toBe(true);
    expect(prescriptionRequestOnly(0)).toBe(false);
    expect(prescriptionRequestOnly(1, { image: "photo" })).toBe(false);
  });
  it("accepts a real JPEG header and rejects a falsely labelled image", () => {
    expect(validatePrescriptionImage("data:image/jpeg;base64," + btoa("\xff\xd8\xfftest"))).toBe(true);
    expect(validatePrescriptionImage("data:image/jpeg;base64," + btoa("not an image"))).toBe(false);
  });
});
