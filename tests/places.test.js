import { describe, it, expect } from "vitest";
import { haversine, buildQuery, parseElements, fmtDist, buddyLine, filterPlaces, cacheKey, clampRadius, fallbackPlaces } from "../src/map/places.js";

const o = { lat: 9.9312, lng: 76.2673 };
describe("places", () => {
  it("haversine ~111km per degree lat", () => {
    expect(Math.round(haversine({ lat: 0, lng: 0 }, { lat: 1, lng: 0 }) / 1000)).toBe(111);
  });
  it("query has all tags and out center", () => {
    const q = buildQuery(9.9, 76.2);
    for (const t of ["fitness_centre", "gym", "park", "pitch", "swimming_pool"]) expect(q).toContain(t);
    expect(q).toContain("out center 60;");
  });
  it("parses, names, sorts, dedupes", () => {
    const json = { elements: [
      { type: "way", id: 1, center: { lat: 9.94, lon: 76.27 }, tags: { leisure: "park" } },
      { type: "node", id: 2, lat: 9.932, lon: 76.268, tags: { leisure: "pitch", sport: "cricket", name: "Nets" } },
      { type: "node", id: 2, lat: 9.932, lon: 76.268, tags: { leisure: "pitch" } },
      { type: "node", id: 3, lat: 9.93, lon: 76.26, tags: { shop: "x" } },
    ] };
    const r = parseElements(json, o);
    expect(r.map((p) => p.name)).toEqual(["Nets", "Unnamed park"]);
    expect(filterPlaces(r, "parks")).toHaveLength(1);
    expect(buddyLine(r)).toMatch(/1 park and 1 turf within 3 km|1 park, 1 turf|1 turf/);
  });
  it("filters pools", () => {
    const list = [{ kind: "pool", name: "Pool" }, { kind: "gym", name: "Gym" }];
    expect(filterPlaces(list, "pools").map((p) => p.name)).toEqual(["Pool"]);
  });
  it("formats distance", () => {
    expect(fmtDist(654)).toBe("650 m");
    expect(fmtDist(1432)).toBe("1.4 km");
  });
  it("cache key is a ~1 km grid", () => {
    expect(cacheKey(9.9312, 76.2673)).toBe("9.93,76.27");
    expect(cacheKey(9.9349, 76.2651)).toBe("9.93,76.27");
    expect(cacheKey(9.9512, 76.2673)).not.toBe(cacheKey(9.9312, 76.2673));
  });
  it("clamps radius", () => {
    expect(clampRadius(99999)).toBe(3000);
    expect(clampRadius(5)).toBe(300);
    expect(clampRadius(NaN)).toBe(3000);
  });
  it("buddyLine counts every category", () => {
    const mk = (kind, dist) => ({ kind, dist, name: "x" });
    const list = [mk("park", 300), mk("park", 900), mk("gym", 1500), mk("turf", 1200), mk("turf", 1600), mk("turf", 1900)];
    expect(buddyLine(list)).toBe("2 parks, 1 gym and 3 turfs within 2 km. Let's go!");
    expect(buddyLine([])).toMatch(/Nothing close/);
  });
  it("fallback filters by distance and refuses far-away points", () => {
    const json = { elements: [
      { type: "node", id: 1, lat: 9.932, lon: 76.268, tags: { leisure: "park", name: "Near" } },
      { type: "node", id: 2, lat: 10.05, lon: 76.3, tags: { leisure: "park", name: "Far" } },
    ] };
    expect(fallbackPlaces(json, o, 3000).map((p) => p.name)).toEqual(["Near"]);
    expect(fallbackPlaces(json, { lat: 28.6, lng: 77.2 }, 3000)).toEqual([]);
  });
});
