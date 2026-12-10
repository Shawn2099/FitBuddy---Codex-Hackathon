// Accountability partner, browser half: create/revoke the share link and poll for nudges (see server/partner.js).
import { toast } from "./ui/shell.js";

const POLL_MS = 20000;
const KEY = "fitbuddy:partnerLine";
const LINE_TTL_MS = 30 * 60 * 1000;
const listeners = new Set();
let last = { active: false, url: null, openedAt: null, partnerName: "", inbox: [], recent: [] };

async function call(path, method = "GET", body) {
  const r = await fetch(`/api/partner/${path}`, {
    method,
    cache: "no-store",
    ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
  });
  if (!r.ok) throw new Error(`partner ${path} ${r.status}`);
  return r.json();
}

export const getPartner = () => last;
export const onPartner = (fn) => (listeners.add(fn), () => listeners.delete(fn));
const emit = () => listeners.forEach((fn) => fn(last));

/** "Arjun says: Get up and do those squats, macha!" */
export function partnerLine(n) {
  if (n.kind === "message") return `${n.from} says: ${n.text}`;
  return n.kind === "cheer" ? `${n.from} is cheering for you! 🎉` : `${n.from} says: ${n.text}`;
}

export async function createInvite() {
  const { url } = await call("invite", "POST");
  await pollInbox();
  return url;
}

export async function revokeInvite() {
  await call("invite", "DELETE");
  localStorage.removeItem(KEY);
  last = { active: false, url: null, openedAt: null, partnerName: "", inbox: [], recent: [] };
  emit();
}

/** Put the latest note in the buddy's speech bubble on Today (until that screen redraws). */
export function showLine(text) {
  const el = document.querySelector("[data-greeting]");
  if (!el) return;
  if (!text) {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY));
      if (saved && Date.now() - saved.at < LINE_TTL_MS) text = saved.text;
    } catch {
      // No saved line.
    }
  }
  if (text && el.textContent !== text) el.textContent = text;
}

export async function pollInbox() {
  let s;
  try {
    s = await call("inbox");
  } catch {
    return last; // offline or an old server
  }
  last = s;
  if (s.inbox.length) {
    const n = s.inbox[s.inbox.length - 1];
    const line = partnerLine(n);
    localStorage.setItem(KEY, JSON.stringify({ text: line, at: Date.now() }));
    toast(line, { iconName: n.kind === "cheer" ? "celebration" : "notifications_active", sub: s.inbox.length > 1 ? `+${s.inbox.length - 1} more on your Profile` : "" });
    showLine(line);
    try {
      await call("ack", "POST", { ids: s.inbox.map((e) => e.id) });
      last = await call("inbox");
    } catch {
      // Will be shown again on the next poll.
    }
  }
  emit();
  return last;
}

export function initPartner() {
  const tick = () => document.visibilityState === "visible" && pollInbox();
  document.addEventListener("visibilitychange", tick);
  window.addEventListener("focus", tick);
  // Today draws after our poll may have fired (and redraws now and then): keep a fresh line in the speech bubble.
  const app = document.getElementById("app");
  if (app) new MutationObserver(() => showLine()).observe(app, { childList: true, subtree: true, characterData: true });
  setInterval(tick, POLL_MS);
  tick();
}
