// GET /api/places?lat=&lng=&r= : nearby gyms, parks, turfs and pools.
// Overpass (several mirrors, raced) -> 7-day disk cache (stale served if Overpass fails) -> bundled Kochi list.
import express from "express";
import { readJson, writeJson } from "./store.js";
import KOCHI from "./kochi-places.json" with { type: "json" };
import { buildQuery, cacheKey, clampRadius, parseElements, fallbackPlaces } from "../src/map/places.js";

const CACHE_FILE = "data/places-cache.json";
const MAX_CACHE = 150; // grid cells kept; oldest dropped first (keeps the D1 row small)
const TTL = 7 * 24 * 3600 * 1000;
const MIRRORS = [
  "https://overpass.openstreetmap.fr/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://overpass-api.de/api/interpreter",
];
const UA = "FitBuddy/1.0 (hackathon demo)";
const QUERY_RADIUS = 3000;

const readCache = () => readJson(CACHE_FILE, {}) ?? {};

function writeCache(key, elements) {
  const c = readCache();
  c[key] = { t: Date.now(), elements };
  const keys = Object.keys(c).sort((a, b) => c[a].t - c[b].t);
  for (const k of keys.slice(0, Math.max(0, keys.length - MAX_CACHE))) delete c[k];
  try {
    writeJson(CACHE_FILE, c);
  } catch {
    /* disk full or read-only: answer without caching */
  }
}

// Race all mirrors; the first one that returns a real Overpass answer wins (some return 200 with an error body).
export async function queryOverpass(lat, lng, { fetchImpl = fetch, timeoutMs = 8000 } = {}) {
  const body = "data=" + encodeURIComponent(buildQuery(lat, lng, QUERY_RADIUS));
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await Promise.any(
      MIRRORS.map(async (url) => {
        const res = await fetchImpl(url, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": UA },
          body,
          signal: ctrl.signal,
        });
        if (!res.ok) throw new Error(`${url} ${res.status}`);
        const json = await res.json();
        if (!Array.isArray(json?.elements)) throw new Error(`${url} bad body`);
        return json.elements;
      }),
    );
  } finally {
    clearTimeout(timer);
    ctrl.abort();
  }
}

const slim = (elements) => elements.map((e) => ({ type: e.type, id: e.id, lat: e.lat, lon: e.lon, center: e.center, tags: e.tags }));

const loadKochi = () => KOCHI ?? { elements: [] };

export async function lookup(lat, lng, radius, { offline = false, fetchImpl } = {}) {
  const origin = { lat, lng };
  const key = cacheKey(lat, lng);
  const cached = offline ? null : readCache()[key];
  const done = (elements, source) => {
    const places = parseElements({ elements }, origin).filter((p) => p.dist <= radius);
    return { source, places };
  };
  if (cached && Date.now() - cached.t < TTL) return done(cached.elements, "cache");
  if (!offline) {
    try {
      // Query around the middle of the grid cell so the cached answer fits everyone in that cell.
      const [cLat, cLng] = key.split(",").map(Number);
      const elements = slim(await queryOverpass(cLat, cLng, { fetchImpl }));
      writeCache(key, elements);
      return done(elements, "live");
    } catch (err) {
      console.warn("places: Overpass failed:", err.errors?.[0]?.message ?? err.message);
    }
    if (cached) return done(cached.elements, "stale");
  }
  const places = fallbackPlaces(loadKochi(), origin, radius);
  return { source: places.length ? "fallback" : "none", places };
}

const router = express.Router();
router.get("/", async (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  const rRaw = req.query.r === undefined ? QUERY_RADIUS : Number(req.query.r);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180 || !Number.isFinite(rRaw)) {
    return res.status(400).json({ error: "lat, lng and r must be numbers" });
  }
  const out = await lookup(lat, lng, clampRadius(rRaw), { offline: process.env.PLACES_OFFLINE === "1" });
  if (out.source === "none") return res.status(502).json({ ...out, error: "map service unavailable" });
  res.json(out);
});

export default router;
