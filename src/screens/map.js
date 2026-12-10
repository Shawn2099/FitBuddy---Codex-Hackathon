// Map: nearby gyms, parks, turfs and pools (server /api/places, from OpenStreetMap) on a live Leaflet map.
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { $, $$ } from "../ui/html.js";
import { view, renderTpl, select } from "../ui/tpl.js";
import { buddyPhoto } from "../ui/buddy.js";
import { topBar, tabBar } from "../ui/shell.js";
import tpl from "../templates/map.tpl?raw";
import { KOCHI, RADIUS_M, KIND_LABEL, fmtDist, walkMin, filterPlaces, buddyLine, directionsUrl } from "../map/places.js";

const FETCH_TIMEOUT = 20000;
const GEO_TIMEOUT = 8000;
// 1x1 transparent tile: a failed OSM tile shows the plain map background, not a broken image.
const BLANK_TILE = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
// Full class strings so Tailwind keeps them.
const KINDS = {
  gym: { icon: "fitness_center", bg: "bg-tertiary-container", fg: "text-on-tertiary-container", pin: "bg-primary text-on-primary border-primary-dim" },
  park: { icon: "park", bg: "bg-primary-container", fg: "text-on-primary-container", pin: "bg-primary-container text-on-primary-container border-primary" },
  pool: { icon: "pool", bg: "bg-tertiary-container", fg: "text-on-tertiary-container", pin: "bg-tertiary-container text-on-tertiary-container border-tertiary" },
  turf: { icon: "sports_soccer", bg: "bg-secondary-container", fg: "text-on-secondary-container", pin: "bg-secondary-container text-on-secondary-container border-secondary" },
};
const FILTERS = ["all", "gyms", "parks", "turfs", "pools"];

export function render(app) {
  const st = { phase: "idle", filter: "all", origin: KOCHI, usingFallback: false, all: [], saved: false };
  let map = null;
  let layer = null;
  let markers = [];
  let token = 0;

  const rows = () => filterPlaces(st.all, st.filter);

  function data() {
    const list = rows().map((p) => ({
      ...KINDS[p.kind],
      name: p.name,
      label: KIND_LABEL[p.kind],
      distText: fmtDist(p.dist),
      walk: walkMin(p.dist),
      sport: p.sport ? ` · ${p.sport}` : "",
      url: directionsUrl(p),
    }));
    const text = {
      idle: ["Find gyms, parks and turfs near you, eda!", "Tap the button and I will look around."],
      locating: ["Finding you...", "Allow location when your phone asks."],
      loading: ["Looking around...", "Asking the map service, one sec."],
      error: ["Couldn't reach the map service.", "Check your connection, then tap Retry."],
      ready: st.saved
        ? ["Couldn't reach the map service. Showing saved places.", buddyLine(st.all)]
        : [buddyLine(st.all), `Within ${RADIUS_M / 1000} km of ${st.usingFallback ? "Kochi city centre" : "you"}.`],
    }[st.phase];
    const busy = st.phase === "locating" || st.phase === "loading";
    const again = st.phase === "error" || st.phase === "ready";
    const retry = st.phase === "error" || (st.phase === "ready" && st.saved);
    return {
      topbar: topBar(),
      tabbar: tabBar("map"),
      photo: buddyPhoto(),
      area: st.usingFallback ? "Kochi" : "Near you",
      line: text[0],
      sub: text[1],
      showFind: !busy,
      findLabel: retry ? "Retry" : st.phase === "ready" ? "Refresh" : "Find places near me",
      findIcon: again ? "refresh" : "my_location",
      usingFallback: st.usingFallback,
      loading: busy,
      skeleton: [{}, {}, {}],
      failed: st.phase === "error",
      emptyText: st.all.length ? "Nothing in this filter nearby. Try another chip!" : "Nothing mapped close by yet. Try the Home workout today?",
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
    for (const s of ["[data-where]", "[data-status]", "[data-list]"]) {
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
    $("[data-use-location]", app)?.addEventListener("click", locate);
    $$("[data-place]", app).forEach((row) => {
      const open = (e) => {
        if (e.target.closest("[data-go]")) return;
        const m = markers[Number(row.dataset.place)];
        if (!m || !map) return;
        $("[data-map]", app).scrollIntoView({ behavior: "smooth", block: "center" });
        map.setView(m.getLatLng(), Math.max(map.getZoom(), 16));
        m.openPopup();
      };
      row.onclick = open;
      row.onkeydown = (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), open(e));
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
      // Desktop Chrome without GPS can wait a long time: cap it ourselves too.
      const guard = setTimeout(() => resolve(null), GEO_TIMEOUT + 500);
      const done = (v) => (clearTimeout(guard), resolve(v));
      navigator.geolocation.getCurrentPosition(
        (p) => done({ lat: p.coords.latitude, lng: p.coords.longitude }),
        () => done(null),
        { enableHighAccuracy: false, timeout: GEO_TIMEOUT, maximumAge: 60000 },
      );
    });
  }

  // The server does the Overpass work (mirrors, disk cache, bundled Kochi list).
  async function fetchPlaces(origin) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT);
    try {
      const res = await fetch(`/api/places?lat=${origin.lat}&lng=${origin.lng}&r=${RADIUS_M}`, { signal: ctrl.signal });
      if (!res.ok) throw new Error(`places ${res.status}`);
      const json = await res.json();
      if (!Array.isArray(json.places)) throw new Error("bad places response");
      return { places: json.places, saved: json.source === "fallback" || json.source === "stale" };
    } finally {
      clearTimeout(timer);
    }
  }

  async function locate() {
    const my = ++token;
    st.phase = "locating";
    patch();
    const pos = await position();
    if (my !== token) return;
    st.usingFallback = !pos;
    st.origin = pos || KOCHI;
    map.setView([st.origin.lat, st.origin.lng], 14);
    st.phase = "loading";
    patch();
    try {
      const r = await fetchPlaces(st.origin);
      if (my !== token) return;
      st.all = r.places;
      st.saved = r.saved;
      st.phase = "ready";
      patch();
      const pts = [[st.origin.lat, st.origin.lng], ...rows().slice(0, 8).map((p) => [p.lat, p.lng])];
      if (pts.length > 1) map.fitBounds(pts, { padding: [30, 30], maxZoom: 16 });
    } catch {
      if (my !== token) return;
      st.all = [];
      st.phase = "error";
      patch();
    }
  }

  view(app, tpl, data());
  map = L.map($("[data-map]", app), { zoomControl: false }).setView([st.origin.lat, st.origin.lng], 14);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap contributors",
    errorTileUrl: BLANK_TILE,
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
