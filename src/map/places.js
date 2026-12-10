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

export function buildQuery(lat, lng, radius = RADIUS_M) {
  const around = `(around:${radius},${lat},${lng})`;
  const tags = ["leisure=fitness_centre", "amenity=gym", "leisure=park", "leisure=pitch", "leisure=sports_centre"];
  const parts = tags.flatMap((t) => ["node", "way", "relation"].map((k) => `${k}[${JSON.stringify(t.split("=")[0])}=${JSON.stringify(t.split("=")[1])}]${around};`));
  return `[out:json][timeout:15];(${parts.join("")});out center 60;`;
}

export function kindOf(tags = {}) {
  if (tags.leisure === "pitch") return "turf";
  if (tags.leisure === "park") return "park";
  if (tags.leisure === "fitness_centre" || tags.amenity === "gym" || tags.leisure === "sports_centre") return "gym";
  return null;
}

const FALLBACK = { gym: "Unnamed gym", park: "Unnamed park", turf: "Unnamed turf" };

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
  return f === "all" ? list : list.filter((p) => p.kind === { gyms: "gym", parks: "park", turfs: "turf" }[f]);
}

export function buddyLine(list) {
  if (!list.length) return "Nothing close by, eda. Try the Home workout today?";
  const near = list.filter((p) => p.dist <= 1000);
  const n = (k) => near.filter((p) => p.kind === k).length;
  if (n("park")) return `${n("park")} park${n("park") > 1 ? "s" : ""} within 1 km, eda! Evening walk?`;
  if (n("turf")) return `${n("turf")} turf${n("turf") > 1 ? "s" : ""} within 1 km, macha! Gather the gang?`;
  if (n("gym")) return `${n("gym")} gym${n("gym") > 1 ? "s" : ""} within 1 km. Easy, no excuses!`;
  const p = list[0];
  return `Nearest is ${p.name}, ${fmtDist(p.dist)} away. Nice little walk, da!`;
}

export const directionsUrl = (p) => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;
