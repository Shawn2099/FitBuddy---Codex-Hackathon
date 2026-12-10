// Map: nearby gyms, parks and turfs from OpenStreetMap (Overpass) on a live Leaflet map.
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { $, $$ } from "../ui/html.js";
import { view, renderTpl, select } from "../ui/tpl.js";
import { buddyPhoto } from "../ui/buddy.js";
import { topBar, tabBar } from "../ui/shell.js";
import tpl from "../templates/map.tpl?raw";
import { KOCHI, RADIUS_M, buildQuery, parseElements, fmtDist, walkMin, filterPlaces, buddyLine, directionsUrl } from "../map/places.js";

const OVERPASS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
];
const CACHE_KEY = "fitbuddy:places";
const TTL = 10 * 60 * 1000;
// Full class strings so Tailwind keeps them.
const KINDS = {
  gym: { icon: "fitness_center", bg: "bg-tertiary-container", fg: "text-on-tertiary-container", pin: "bg-primary text-on-primary border-primary-dim" },
  park: { icon: "park", bg: "bg-primary-container", fg: "text-on-primary-container", pin: "bg-primary-container text-on-primary-container border-primary" },
  turf: { icon: "sports_soccer", bg: "bg-secondary-container", fg: "text-on-secondary-container", pin: "bg-secondary-container text-on-secondary-container border-secondary" },
};
const FILTERS = ["all", "gyms", "parks", "turfs"];

export function render(app) {
  const st = { phase: "idle", filter: "all", origin: KOCHI, usingFallback: false, all: [], note: "" };
  let map = null;
  let layer = null;
  let markers = [];
  let token = 0;

  const rows = () => filterPlaces(st.all, st.filter);

  function data() {
    const list = rows().map((p) => ({
      ...KINDS[p.kind],
      name: p.name,
      distText: fmtDist(p.dist),
      walk: walkMin(p.dist),
      sport: p.sport ? ` · ${p.sport}` : "",
      url: directionsUrl(p),
    }));
    const text = {
      idle: ["Find gyms, parks and turfs near you, eda!", "Tap the button and I will look around."],
      locating: ["Finding you...", "Allow location when your phone asks."],
      loading: ["Looking around...", st.note || "Asking OpenStreetMap, one sec."],
      error: ["Could not load places, macha.", "OpenStreetMap is slow or you are offline."],
      ready: [buddyLine(st.all), st.note || `Within ${RADIUS_M / 1000} km of ${st.usingFallback ? "Kochi city centre" : "you"}.`],
    }[st.phase];
    const busy = st.phase === "locating" || st.phase === "loading";
    const again = st.phase === "error" || st.phase === "ready";
    return {
      topbar: topBar(),
      tabbar: tabBar("map"),
      photo: buddyPhoto(),
      area: st.usingFallback ? "Kochi" : "Near you",
      line: text[0],
      sub: text[1],
      showFind: !busy,
      findLabel: st.phase === "error" ? "Retry" : st.phase === "ready" ? "Refresh" : "Find places near me",
      findIcon: again ? "refresh" : "my_location",
      ready: st.phase === "ready",
      has: list.length > 0,
      places: list,
      ...Object.fromEntries(FILTERS.map((k) => [`f_${k}`, String(k === st.filter)])),
    };
  }

  // Re-render only the status card and the list so the Leaflet map keeps its state.
  function patch() {
    const tmp = document.createElement("div");
    tmp.innerHTML = renderTpl(tpl, data());
    for (const s of ["[data-status]", "[data-list]"]) {
      const cur = $(s, app);
      const next = $(s, tmp);
      if (cur && next) cur.replaceWith(next);
      else if (cur) cur.remove();
      else if (next) $("[data-map]", app).closest("section").after(next);
    }
    bindDynamic();
    drawMarkers();
  }

  function bindDynamic() {
    $("[data-find]", app)?.addEventListener("click", locate);
    $$("[data-place]", app).forEach((row) => {
      row.onclick = (e) => {
        if (e.target.closest("[data-go]")) return;
        const m = markers[Number(row.dataset.place)];
        if (!m || !map) return;
        $("[data-map]", app).scrollIntoView({ behavior: "smooth", block: "center" });
        map.setView(m.getLatLng(), Math.max(map.getZoom(), 16));
        m.openPopup();
      };
    });
  }

  function pinIcon(kind) {
    const k = KINDS[kind];
    return L.divIcon({
      className: "",
      iconSize: [40, 40],
      iconAnchor: [20, 20],
      popupAnchor: [0, -20],
      html: `<div class="w-10 h-10 rounded-full ${k.pin} border-2 border-b-4 flex items-center justify-center shadow-md"><span class="material-symbols-outlined text-lg" style="font-variation-settings: 'FILL' 1;">${k.icon}</span></div>`,
    });
  }

  function drawMarkers() {
    if (!map) return;
    layer.clearLayers();
    markers = rows().map((p) => {
      const pop = document.createElement("div");
      const b = document.createElement("b");
      b.textContent = p.name;
      pop.append(b, document.createElement("br"), `${fmtDist(p.dist)} · ${walkMin(p.dist)} min walk`);
      return L.marker([p.lat, p.lng], { icon: pinIcon(p.kind), title: p.name }).bindPopup(pop).addTo(layer);
    });
    L.marker([st.origin.lat, st.origin.lng], {
      interactive: false,
      icon: L.divIcon({
        className: "",
        iconSize: [20, 20],
        html: '<div class="relative flex items-center justify-center"><span class="animate-ping absolute inline-flex h-8 w-8 rounded-full bg-primary-fixed opacity-75"></span><span class="relative inline-flex rounded-full h-5 w-5 bg-primary border-2 border-surface-container-lowest shadow-md"></span></div>',
      }),
    }).addTo(layer);
  }

  function position() {
    return new Promise((resolve) => {
      if (!navigator.geolocation) return resolve(null);
      navigator.geolocation.getCurrentPosition(
        (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
        () => resolve(null),
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
      );
    });
  }

  async function fetchPlaces(origin) {
    const key = `${origin.lat.toFixed(3)},${origin.lng.toFixed(3)}`;
    try {
      const c = JSON.parse(sessionStorage.getItem(CACHE_KEY) || "null");
      if (c && c.key === key && Date.now() - c.t < TTL) return c.places;
    } catch {
      /* ignore bad cache */
    }
    // Public Overpass servers fail now and then (502/504): try the next mirror, then fall back
    // to the last places we found for this spot (kept in localStorage), so the demo never shows an empty map.
    const body = "data=" + encodeURIComponent(buildQuery(origin.lat, origin.lng));
    // Ask every mirror at once and take the first good answer; cancel the rest.
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 40000);
    let lastErr;
    try {
      const places = await Promise.any(
        OVERPASS.map(async (url) => {
          const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body,
            signal: ctrl.signal,
          });
          if (!res.ok) throw new Error(`Overpass ${res.status}`);
          return parseElements(await res.json(), origin);
        }),
      );
      ctrl.abort();
      const entry = JSON.stringify({ key, t: Date.now(), places });
      try {
        sessionStorage.setItem(CACHE_KEY, entry);
        localStorage.setItem(CACHE_KEY, entry);
      } catch {
        /* storage full */
      }
      return places;
    } catch (err) {
      lastErr = err.errors?.[0] ?? err;
    } finally {
      clearTimeout(timer);
    }
    try {
      const stale = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
      if (stale && stale.key === key) return stale.places;
    } catch {
      /* ignore bad cache */
    }
    throw lastErr ?? new Error("Overpass unavailable");
  }

  async function locate() {
    const my = ++token;
    st.phase = "locating";
    patch();
    const pos = await position();
    if (my !== token) return;
    st.usingFallback = !pos;
    st.origin = pos || KOCHI;
    st.note = pos ? "" : "No location access, so showing Kochi city centre.";
    map.setView([st.origin.lat, st.origin.lng], 14);
    st.phase = "loading";
    patch();
    try {
      st.all = await fetchPlaces(st.origin);
      if (my !== token) return;
      st.phase = "ready";
      patch();
      const pts = [[st.origin.lat, st.origin.lng], ...rows().slice(0, 8).map((p) => [p.lat, p.lng])];
      if (pts.length > 1) map.fitBounds(pts, { padding: [30, 30], maxZoom: 16 });
    } catch {
      if (my !== token) return;
      st.phase = "error";
      patch();
    }
  }

  view(app, tpl, data());
  map = L.map($("[data-map]", app), { zoomControl: false }).setView([st.origin.lat, st.origin.lng], 14);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap contributors",
  }).addTo(map);
  layer = L.layerGroup().addTo(map);
  drawMarkers();
  bindDynamic();
  const chips = $$("[data-filter]", app);
  chips.forEach((c) =>
    c.addEventListener("click", () => {
      select(chips, c);
      st.filter = c.dataset.filter;
      patch();
    }),
  );
  $("[data-recenter]", app).onclick = () => map.setView([st.origin.lat, st.origin.lng], 15);
  // Auto-run on open: the browser asks for permission itself; denial falls back to Kochi.
  locate();

  return () => {
    token++;
    map.remove();
  };
}
