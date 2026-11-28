import { describe, expect, it } from "bun:test";
import { mergeRiderPatch, orderMapPoints, trackingPoint } from "../src/lib/order-map-state";

describe("real order map positions", () => {
  it("delivery displays the server's exact rider location", () => {
    expect(orderMapPoints({ pickup: false, rider: { lat: 31.18, lng: 31.71 }, address: { lat: 31.2, lng: 31.8 } })).toMatchObject({ rider: { lat: 31.18, lng: 31.71 }, destination: { lat: 31.2, lng: 31.8 } });
  });
  it("self pickup displays the branch but never invents a delivery rider", () => {
    expect(orderMapPoints({ pickup: true, store: { lat: 31.18, lng: 31.71 }, rider: { lat: 31.2, lng: 31.8 }, address: { lat: 31.2, lng: 31.8 } })).toEqual({ store: { lat: 31.18, lng: 31.71 }, rider: null, destination: null });
  });
  it("missing coordinates do not become a fallback customer location", () => {
    expect(trackingPoint({ lat: null, lng: null })).toBeNull();
    expect(trackingPoint({ lat: 95, lng: 31 })).toBeNull();
    expect(trackingPoint({ lat: true, lng: 31 })).toBeNull();
  });
  it("accepts the branch GeoJSON coordinates without reversing them", () => {
    expect(trackingPoint({ location: { coordinates: [31.71, 31.18] } })).toEqual({ lat: 31.18, lng: 31.71 });
  });
  it("rider GPS patches retain the existing name and phone", () => {
    expect(mergeRiderPatch({ name: "Captain", phone: "01012345678", lat: 31.1, lng: 31.7 }, { lat: 31.18, lng: 31.71 })).toEqual({ name: "Captain", phone: "01012345678", lat: 31.18, lng: 31.71 });
  });
});