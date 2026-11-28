import { describe, expect, it } from "bun:test";
import { normalizeLivePayload } from "../src/lib/realtime";

describe("normalizeLivePayload", () => {
  it("does not display an invalid GPS payload as a courier position", () => {
    expect(normalizeLivePayload({ location: { lat: null, lng: null } })).toBeNull();
    expect(normalizeLivePayload({ lat: 95, lng: 31 })).toBeNull();
  });
  it("applies an order.updated status change", () => {
    const update = normalizeLivePayload({
      type: "order.updated",
      data: { _id: "o1", status: "on_the_way", etaMinutes: 12 },
    });
    expect(update).toMatchObject({ _id: "o1", status: "on_the_way", etaMinutes: 12 });
  });

  it("reads rider coordinates from an order.location event", () => {
    const update = normalizeLivePayload({
      type: "order.location",
      data: { orderId: "o1", location: { lat: 31.0409, lng: 31.3785 } },
    });
    expect(update?.rider).toEqual({ lat: 31.0409, lng: 31.3785 });
  });

  it("accepts flat courier payloads with latitude/longitude keys", () => {
    const update = normalizeLivePayload({
      event: "order.location",
      courier: { name: "محمود", phone: "01000000000", latitude: 31.05, longitude: 31.38 },
    });
    expect(update?.rider).toEqual({
      name: "محمود",
      phone: "01000000000",
      lat: 31.05,
      lng: 31.38,
    });
  });

  it("normalises a route polyline from tuples and objects", () => {
    const tuples = normalizeLivePayload({
      type: "order.location",
      data: { route: [[31.0, 31.3], [31.1, 31.4]] },
    });
    expect(tuples?.route).toEqual([
      { lat: 31.0, lng: 31.3 },
      { lat: 31.1, lng: 31.4 },
    ]);

    const objects = normalizeLivePayload({
      type: "order.location",
      data: { path: [{ lat: 31.0, lng: 31.3 }, { latitude: 31.2, longitude: 31.5 }] },
    });
    expect(objects?.route).toHaveLength(2);
  });

  it("drops keep-alives and malformed frames", () => {
    expect(normalizeLivePayload(null)).toBeNull();
    expect(normalizeLivePayload("ping")).toBeNull();
    expect(normalizeLivePayload({ type: "heartbeat", data: {} })).toBeNull();
    expect(normalizeLivePayload({ type: "order.location", data: { route: [[1]] } })).toBeNull();
  });
});
