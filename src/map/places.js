// Pure helpers for the Map tab: distance, Overpass query building, result parsing, copy.
export const KOCHI = { lat: 9.9312, lng: 76.2673 };
export const RADIUS_M = 3000;

export function haversine(a, b) {
  const R = 6371000;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Lean query: one union, regex on the leisure value, hard cap on results.
export function buildQuery(lat, lng, radius = RADIUS_M) {
  const around = `(around:${Math.round(radius)},${lat},${lng})`;
  return `[out:json][timeout:15];(nwr["leisure"~"^(park|fitness_centre|pitch|swimming_pool|sports_centre)$"]${around};nwr["amenity"="gym"]${around};);out center 60;`;
}

// ~1 km grid (0.01 degree) so nearby visitors share one cached lookup.
export function cacheKey(lat, lng) {
  return `${lat.toFixed(2)},${lng.toFixed(2)}`;
}

export const clampRadius = (r) => Math.min(3000, Math.max(300, Number.isFinite(r) ? r : RADIUS_M));

export function nearKochi(p, km = 25) {
  return haversine(p, KOCHI) <= km * 1000;
}

export function kindOf(tags = {}) {
  if (tags.leisure === "pitch") return "turf";
  if (tags.leisure === "park") return "park";
  if (tags.leisure === "swimming_pool") return "pool";
  if (tags.leisure === "fitness_centre" || tags.amenity === "gym" || tags.leisure === "sports_centre") return "gym";
  return null;
}

const FALLBACK = { gym: "Unnamed gym", park: "Unnamed park", turf: "Unnamed turf", pool: "Swimming pool" };
export const KIND_LABEL = { gym: "Gym", park: "Park", turf: "Turf", pool: "Pool" };

export function parseElements(json, origin) {
  const seen = new Set();
  const out = [];
  for (const e of json?.elements ?? []) {
    const kind = kindOf(e.tags);
    const lat = e.lat ?? e.center?.lat;
    const lng = e.lon ?? e.center?.lon;
    if (!kind || lat == null || lng == null) continue;
    const id = `${e.type}${e.id}`;
    if (seen.has(id)) continue;
    seen.add(id);
    const sport = kind === "turf" && e.tags.sport ? e.tags.sport.split(";")[0].replace(/_/g, " ") : "";
    out.push({ id, kind, lat, lng, name: e.tags.name || FALLBACK[kind], sport, dist: haversine(origin, { lat, lng }) });
  }
  return out.sort((a, b) => a.dist - b.dist);
}

export function fmtDist(m) {
  return m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`;
}

export const walkMin = (m) => Math.max(1, Math.round(m / 80));

export function filterPlaces(list, f) {
  return f === "all" ? list : list.filter((p) => p.kind === { gyms: "gym", parks: "park", turfs: "turf", pools: "pool" }[f]);
}

// Bundled Kochi list -> places near `origin` within `radius` m (empty when origin is far from Kochi).
export function fallbackPlaces(json, origin, radius = RADIUS_M) {
  if (!nearKochi(origin)) return [];
  return parseElements(json, origin).filter((p) => p.dist <= radius);
}

const plural = (n, w) => `${n} ${w}${n > 1 ? "s" : ""}`;
const joinList = (a) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);

export function buddyLine(list) {
  if (!list.length) return "Nothing close by. Try the Home workout today?";
  // Smallest radius (1, 2 or 3 km) that holds at least 3 places; otherwise everything within 3 km.
  const km = [1, 2].find((k) => list.filter((p) => p.dist <= k * 1000).length >= 3) ?? 3;
  {
    const near = list.filter((p) => p.dist <= km * 1000);
    const parts = [["park", "park"], ["gym", "gym"], ["turf", "turf"], ["pool", "pool"]]
      .map(([k, w]) => [near.filter((p) => p.kind === k).length, w])
      .filter(([n]) => n)
      .map(([n, w]) => plural(n, w));
    if (parts.length) return `${joinList(parts)} within ${km} km. Let's go!`;
  }
  const p = list[0];
  return `Nearest is ${p.name}, ${fmtDist(p.dist)} away. Nice little walk, da!`;
}

export const directionsUrl = (p) => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;
