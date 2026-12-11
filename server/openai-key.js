// Bring your own key: each user's OpenAI key comes from their browser (Settings) in the X-OpenAI-Key header,
// is used for that one request and is never stored or logged here. The server's own OPENAI_API_KEY (laptop .env)
// is only a fallback; on Cloudflare none is set, so every user pays for their own AI use.
import { onWorkers } from "./runtime.js";

export const KEY_HEADER = "x-openai-key";

// eslint-disable-next-line no-control-regex
const BAD_CHARS = /[\s\u0000-\u001f\u007f]/;

export function looksLikeKey(k) {
  return typeof k === "string" && k.startsWith("sk-") && k.length >= 20 && k.length <= 300 && !BAD_CHARS.test(k);
}

/** The header key is honoured only for same-origin requests (no Origin, or Origin host = Host). */
function sameOrigin(req) {
  const origin = req.headers?.origin;
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
}

/** The server's own key: laptop .env only. On Cloudflare never, so nobody spends the operator's credit. */
export function serverKey() {
  return onWorkers ? null : process.env.OPENAI_API_KEY || null;
}

export function openaiKey(req) {
  const given = req?.headers?.[KEY_HEADER];
  if (given !== undefined && given !== "") {
    if (!sameOrigin(req)) return null; // a key sent cross-origin is never used, and never swapped for the server's
    if (looksLikeKey(given)) return given;
  }
  return serverKey();
}

export const NO_KEY = { error: "Add your OpenAI API key in Settings to use this.", code: "no_key" };
/** OpenAI answered 401: the user's key is wrong, revoked or out of credit permissions. */
export const BAD_KEY = { error: "OpenAI rejected your API key. Check it in Settings.", code: "bad_key" };

export function requireKey(req, res, next) {
  const key = openaiKey(req);
  if (!key) return res.status(401).json(NO_KEY);
  req.openaiKey = key;
  next();
}

/** GET /api/key/check: ask OpenAI whether the key works. Never returns the key. */
export async function checkKey(req, res) {
  try {
    const r = await fetch("https://api.openai.com/v1/models", {
      headers: { Authorization: `Bearer ${req.openaiKey}` },
      signal: AbortSignal.timeout(10_000),
    });
    if (r.ok) return res.json({ ok: true });
    if (r.status === 401 || r.status === 403) return res.status(400).json({ ok: false, error: "OpenAI rejected this key" });
    res.status(502).json({ ok: false, error: "Could not reach OpenAI. Try again." });
  } catch {
    res.status(502).json({ ok: false, error: "Could not reach OpenAI. Try again." });
  }
}

/** Remove anything key-shaped from text before it is logged (OpenAI error messages quote part of a bad key). */
export const redact = (s) => String(s ?? "").replace(/sk-[\w*-]+/g, "sk-[hidden]");
