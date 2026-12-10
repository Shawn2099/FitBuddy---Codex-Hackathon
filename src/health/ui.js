// Small isolated UI blocks for Google Health: a Settings row and a Progress card.
// Each mounts into an empty placeholder element and redraws itself; no other screen state is touched.
import { esc } from "../ui/html.js";
import { cachedHealth, disconnectHealth, fetchStatus, isSample, refreshHealth, setSample } from "./client.js";

const CHIP = `<span class="text-[10px] font-bold uppercase tracking-wide rounded-full px-2 py-0.5 bg-tertiary-fixed text-on-tertiary-fixed" data-health-sample>Sample data</span>`;

/** Real data replaces the sample: once the server says connected, the sample switch goes off. */
async function liveStatus() {
  const st = await fetchStatus();
  if (st.connected) setSample(false);
  return st.connected ? st : { ...st, connected: isSample(), sample: isSample() };
}

const ICON = (n, cls = "") => `<span class="material-symbols-outlined ${cls}">${n}</span>`;
const BTN = "h-10 px-4 rounded-xl font-label-lg text-label-lg border-b-4 flex items-center gap-1.5 active:translate-y-0.5 active:border-b-0 transition-all duration-150";
const BTN_PRIMARY = `${BTN} bg-primary text-on-primary border-primary-dim`;
const BTN_QUIET = `${BTN} bg-surface-container text-on-surface-variant border-surface-variant`;
const fmt = (n) => (n == null ? "-" : Number(n).toLocaleString("en-US"));

/** 7 bars, oldest to newest. */
export function stepBars(days) {
  const max = Math.max(1, ...days.map((d) => d.steps ?? 0));
  const last = days.length - 1;
  return `<div class="flex items-end gap-1.5 h-16" data-health-bars>${days
    .map((d, i) => {
      const h = d.steps == null ? 4 : Math.max(6, Math.round((d.steps / max) * 100));
      const label = new Date(`${d.date}T12:00:00`).toLocaleDateString(undefined, { weekday: "short" }).slice(0, 2);
      return `<div class="flex-1 flex flex-col items-center gap-1 h-full justify-end" title="${esc(d.date)}: ${fmt(d.steps)} steps">
<div class="w-full rounded-t-md ${i === last ? "bg-primary" : "bg-primary-container"} ${d.steps == null ? "opacity-30" : ""}" style="height:${h}%"></div>
<span class="text-[10px] text-on-surface-variant leading-none">${esc(label)}</span></div>`;
    })
    .join("")}</div>`;
}

function stat(icon, value, label) {
  return `<div class="flex-1 min-w-0 rounded-xl bg-surface-container p-2.5 flex flex-col items-center text-center">
${ICON(icon, "text-[22px] text-primary")}<div class="font-title-md text-title-md text-on-surface">${esc(value)}</div><div class="text-xs text-on-surface-variant">${esc(label)}</div></div>`;
}

/** Progress card. el = the [data-health-card] placeholder. */
export async function mountHealthCard(el) {
  if (!el) return;
  const status = await liveStatus();
  if (!el.isConnected) return;
  if (!status.connected) return void (el.innerHTML = ""); // Progress shows the card only once connected
  const shell = (inner) => `<section aria-label="Google Health" class="bg-surface-container-lowest rounded-xl border-2 border-surface-variant border-b-4 p-4 flex flex-col gap-3">${inner}</section>`;
  const paint = (c) => {
    const t = c?.today;
    el.innerHTML = shell(`<div class="flex flex-wrap items-center justify-between gap-x-2 gap-y-1"><div class="font-title-md text-title-md text-on-surface flex items-center gap-2 whitespace-nowrap">${ICON("monitor_heart", "text-[24px] text-primary")}Google Health</div>
<span class="flex items-center gap-2">${status.sample ? CHIP : ""}<span class="text-xs font-bold text-primary flex items-center gap-1">${ICON("check_circle", "text-[16px]")}Connected</span></span></div>
${
  t
    ? `<div class="flex gap-2" data-health-stats>${stat("directions_walk", fmt(t.steps), "steps")}${stat("bedtime", t.sleepHours == null ? "-" : `${t.sleepHours} h`, "sleep")}${stat("favorite", t.restingHr ?? t.avgHr ?? "-", t.restingHr != null ? "resting HR" : "avg HR")}</div>
${t.activeMinutes != null ? `<div class="text-sm text-on-surface-variant">${esc(t.activeMinutes)} active minutes today</div>` : ""}
${stepBars(c.days)}`
    : `<div class="text-sm text-on-surface-variant">Fetching your numbers...</div>`
}`);
  };
  paint(cachedHealth());
  paint(await refreshHealth());
}

/** Settings row. el = the [data-health-row] placeholder. */
export async function mountHealthRow(el, { onChange } = {}) {
  if (!el) return;
  const status = await liveStatus();
  if (!el.isConnected) return;
  const row = (right, sub, extra = "", chip = "") => `<div class="p-4 flex flex-col gap-3" data-health-state="${status.configured ? (status.connected ? "connected" : "idle") : "off"}">
<div class="flex items-center justify-between gap-3"><div class="flex items-center gap-3.5 min-w-0">
<div class="w-11 h-11 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">${ICON("monitor_heart", "text-2xl")}</div>
<div class="min-w-0"><div class="font-body font-bold text-base text-on-surface flex items-center gap-2 flex-wrap">Google Health ${chip}</div><div class="text-xs text-on-surface-variant">${sub}</div></div>${right}</div>${extra}</div>`;
  if (!status.connected) {
    el.innerHTML = row(`<button class="${BTN_PRIMARY} shrink-0" data-health-connect type="button">Connect</button>`, "Sync steps, sleep and heart rate");
    el.querySelector("[data-health-connect]").onclick = () => {
      if (status.configured) return void (location.href = "/api/health-data/connect");
      setSample(true); // no Google keys on the server yet: "connect" the labelled sample source
      onChange?.();
      mountHealthRow(el, { onChange });
    };
    return;
  }
  el.innerHTML = row(`<button class="${BTN_QUIET} shrink-0" data-health-disconnect type="button">Disconnect</button>`, `<span class="text-primary font-bold">Connected &#10003;</span>`, "", status.sample ? CHIP : "");
  el.querySelector("[data-health-disconnect]").onclick = async () => {
    if (!confirm("Disconnect Google Health? Your buddy will stop seeing steps and sleep.")) return;
    await disconnectHealth();
    onChange?.();
    mountHealthRow(el, { onChange });
  };
}
