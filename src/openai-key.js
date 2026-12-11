// Bring your own OpenAI key: it lives in this browser (localStorage) and rides along on FitBuddy's own
// /api/ requests as X-OpenAI-Key, so the server uses it for this user's AI calls and never stores it.
export const STORAGE_KEY = "fitbuddy.openaiKey";
export const HEADER = "X-OpenAI-Key";

const storage = () => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
};

export function getKey() {
  return storage()?.getItem(STORAGE_KEY) ?? "";
}

export function setKey(key) {
  storage()?.setItem(STORAGE_KEY, String(key).trim());
}

export function clearKey() {
  storage()?.removeItem(STORAGE_KEY);
}

export const hasKey = () => looksLikeKey(getKey());

export function looksLikeKey(k) {
  const s = String(k ?? "");
  return s.startsWith("sk-") && s.length >= 20 && s.length <= 300 && !/\s/.test(s);
}

/** True when the URL is on this origin and under /api/. */
export function isOwnApi(url, origin = globalThis.location?.origin) {
  try {
    const u = new URL(url, origin);
    return u.origin === origin && u.pathname.startsWith("/api/");
  } catch {
    return false;
  }
}

let installed = false;

/** Wrap window.fetch once so same-origin /api/ calls carry the user's key. */
export function installKeyHeader(win = globalThis) {
  if (installed || typeof win.fetch !== "function") return;
  installed = true;
  const original = win.fetch.bind(win);
  win.fetch = (input, init) => {
    const key = getKey();
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input?.url;
    if (!key || !isOwnApi(url, win.location?.origin)) return original(input, init);
    if (typeof Request !== "undefined" && input instanceof Request && !init) {
      const headers = new Headers(input.headers);
      headers.set(HEADER, key);
      return original(new Request(input, { headers }));
    }
    const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
    headers.set(HEADER, key);
    return original(input, { ...init, headers });
  };
}

/** Test helper. */
export function _resetInstall() {
  installed = false;
}

export const NO_KEY_MESSAGE = "Add your OpenAI API key in Settings to use Buddy's AI.";
