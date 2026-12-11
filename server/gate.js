// PIN gate for requests that arrive through the public Cloudflare tunnel.
// Localhost and LAN requests (no cf-* headers) are never gated.
import crypto from "node:crypto";
import path from "node:path";
import express from "express";
import { readJson, readText, writeJson, writeText } from "./store.js";
import { onWorkers } from "./runtime.js";

const COOKIE = "fb_gate";
const MAX_TRIES = 5;
const GLOBAL_MAX_TRIES = 30; // wrong passcodes from all IPs together per window (stops spreading a brute force over many IPs)
const WINDOW_MS = 10 * 60 * 1000;
const GLOBAL = "*";
// Public without the passcode: health check, the ChatGPT connector (its own secret token), and the partner page plus
// its two token-guarded calls. App-owned partner routes (/api/partner/invite, /inbox, /ack) stay behind the gate.
const EXEMPT = [/^\/api\/health$/, /^\/mcp(?:\/.*)?$/, /^\/p\/[0-9a-f]{32}\/?$/, /^\/api\/partner\/[0-9a-f]{32}\/(?:status|nudge)$/];

// On Cloudflare Workers every request comes through Cloudflare, so everything is gated.
export const isTunnelled = (headers) => onWorkers || Boolean(headers["cf-connecting-ip"] || headers["cf-ray"]);

export function isExempt(p) {
  if (p === "/__gate") return true;
  return EXEMPT.some((re) => re.test(p));
}

/** Gate cookie value. Includes the passcode, so changing FITBUDDY_PIN signs everyone out. */
export const sign = (secret, pin = "") => crypto.createHmac("sha256", secret).update(`ok:${pin}`).digest("hex");

export function safeEqual(a, b) {
  const ha = crypto.createHash("sha256").update(String(a)).digest();
  const hb = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export function verifyCookie(header, secret, pin = "") {
  const m = String(header || "").match(new RegExp(`(?:^|;\\s*)${COOKIE}=([0-9a-f]+)`));
  return Boolean(m) && safeEqual(m[1], sign(secret, pin));
}

/**
 * Wrong-passcode limiter: `max` fails per IP and `globalMax` fails from all IPs together, per window.
 * With `file`, the counts are stored (Cloudflare: shared by all isolates via D1); the global count is under "*".
 */
export function createLimiter(max = MAX_TRIES, windowMs = WINDOW_MS, now = Date.now, file = null, globalMax = GLOBAL_MAX_TRIES) {
  let hits = new Map();
  const load = () => {
    if (file) hits = new Map(Object.entries(readJson(file, {}) ?? {}));
  };
  const save = () => {
    if (!file) return;
    const t = now();
    const out = {};
    for (const [ip, list] of hits) {
      const keep = list.filter((x) => t - x < windowMs);
      if (keep.length) out[ip] = keep;
    }
    writeJson(file, out);
  };
  const recent = (ip) => {
    const t = now();
    const list = (hits.get(ip) || []).filter((x) => t - x < windowMs);
    hits.set(ip, list);
    return list;
  };
  const key = (ip) => (String(ip ?? "") === GLOBAL ? "_*" : String(ip ?? "unknown"));
  return {
    blocked: (ip) => (load(), recent(key(ip)).length >= max || recent(GLOBAL).length >= globalMax),
    fail: (ip) => (load(), recent(key(ip)).push(now()), recent(GLOBAL).push(now()), save()),
    reset: (ip) => (load(), hits.delete(key(ip)), save()),
  };
}

export const safeNext = (n) => (typeof n === "string" && /^\/(?![/\\])/.test(n) ? n : "/");

function loadFile(file, make) {
  const v = (readText(file) ?? "").trim();
  if (v) return v;
  const made = make();
  writeText(file, made + "\n", { mode: 0o600 });
  return made;
}

export function loadPin(dir = "data", env = process.env) {
  if (/^\d{4,8}$/.test(env.FITBUDDY_PIN || "")) return env.FITBUDDY_PIN;
  return loadFile(path.join(dir, "pin.txt"), () => String(crypto.randomInt(0, 1e6)).padStart(6, "0"));
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export function gatePage({ next = "/", error = "", title = "Enter the FitBuddy passcode", hint = "" } = {}) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#0FB5A3">
<title>FitBuddy</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Lexend:wght@400;600;800&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0FB5A3;font-family:Lexend,system-ui,-apple-system,"Segoe UI",sans-serif;color:#10302c}
main{width:min(92vw,380px);background:#fff;border-radius:28px;padding:32px 24px;text-align:center;box-shadow:0 8px 0 rgba(0,0,0,.15)}
.buddy{width:96px;height:96px;margin:-76px auto 14px;border-radius:50%;background:#FFD54A;border:5px solid #fff;box-shadow:0 5px 0 #d9a900;position:relative}
.buddy i{position:absolute;top:36px;width:12px;height:16px;border-radius:50%;background:#10302c}
.buddy i:nth-child(1){left:26px}.buddy i:nth-child(2){right:26px}
.buddy b{position:absolute;left:30px;top:56px;width:36px;height:18px;border-bottom:5px solid #10302c;border-radius:0 0 36px 36px}
h1{font-size:22px;font-weight:800;margin:0 0 6px}p{margin:0 0 18px;color:#4a6b66;font-size:14px}
input{width:100%;font:800 32px Lexend,system-ui,sans-serif;letter-spacing:.35em;text-align:center;padding:14px 8px;border:3px solid #cfe9e5;border-radius:16px;outline:none;color:#10302c}
input:focus{border-color:#0FB5A3}
button{width:100%;margin-top:16px;padding:16px;font:800 18px Lexend,system-ui,sans-serif;color:#fff;background:#0FB5A3;border:0;border-bottom:6px solid #0a8a7b;border-radius:16px;cursor:pointer}
button:active{transform:translateY(3px);border-bottom-width:3px}
.hint{color:#10302c;font-weight:800;letter-spacing:.15em}
.err{color:#c0392b;font-weight:600;margin:12px 0 0;font-size:14px}
</style></head><body><main>
<div class="buddy" aria-hidden="true"><i></i><i></i><b></b></div>
<h1>${esc(title)}</h1><p>${hint ? `Hint: the passcode is <b class="hint">${esc(hint)}</b>` : "Ask the person who shared this link."}</p>
${error ? "" : `<form method="post" action="/__gate"><input type="hidden" name="next" value="${esc(next)}">
<input name="pin" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="8" autofocus required aria-label="Passcode">
<button type="submit">Let me in</button></form>`}
${error ? `<p class="err">${esc(error)}</p>` : ""}
</main></body></html>`;
}

export const LOCKED_NO_PIN = "FitBuddy is locked: set the FITBUDDY_PIN secret (wrangler secret put FITBUDDY_PIN), 6-8 digits.";

export function createGate({ pin, secret, limiter = createLimiter(), showHint = false, locked = LOCKED_NO_PIN }) {
  if (!pin) {
    // Cloudflare without a usable FITBUDDY_PIN: refuse everything rather than run an open server.
    return (_req, res) => res.status(503).type("text").send(locked);
  }
  const token = sign(secret, pin);
  const hint = showHint ? pin : "";
  const router = express.Router();
  router.post("/__gate", express.urlencoded({ extended: false, limit: "2kb" }), (req, res) => {
    const ip = req.headers["cf-connecting-ip"] || req.ip;
    if (limiter.blocked(ip)) {
      return res.status(429).type("html").send(gatePage({ title: "Too many tries", error: "Too many tries, wait a bit." }));
    }
    const next = safeNext(req.body?.next);
    if (!safeEqual(req.body?.pin ?? "", pin)) {
      limiter.fail(ip);
      return res.status(401).type("html").send(gatePage({ next, error: "", hint }).replace("</main>", `<p class="err">Wrong passcode, try again.</p></main>`));
    }
    limiter.reset(ip);
    res.setHeader("Set-Cookie", `${COOKIE}=${token}; HttpOnly; Secure; SameSite=Lax; Max-Age=${30 * 86400}; Path=/`);
    res.redirect(303, next);
  });
  router.use((req, res, next) => {
    if (!isTunnelled(req.headers) || isExempt(req.path) || verifyCookie(req.headers.cookie, secret, pin)) return next();
    res.setHeader("Cache-Control", "no-store");
    if (req.method === "GET" && String(req.headers.accept || "").includes("text/html")) {
      return res.status(200).type("html").send(gatePage({ next: req.originalUrl, hint }));
    }
    res.status(401).json({ error: "passcode required" });
  });
  return router;
}

// Built on the first request, not at import: Workers forbid random values in global scope, and on
// Cloudflare the passcode must come from the FITBUDDY_PIN secret (a generated one would be unknowable).
const dir = path.resolve("data");
let built = null;
// Cloudflare is public, so its passcode must be 6-8 digits; the laptop keeps accepting 4-8.
export const cloudPin = (env = process.env) => (/^\d{6,8}$/.test(env.FITBUDDY_PIN || "") ? env.FITBUDDY_PIN : null);
export function currentPin(env = process.env) {
  if (onWorkers) return cloudPin(env);
  return loadPin(dir, env);
}
export function lockedMessage(env = process.env) {
  return /^\d{1,5}$/.test(env.FITBUDDY_PIN || "")
    ? "FitBuddy is locked: FITBUDDY_PIN is too short. Use 6-8 digits (wrangler secret put FITBUDDY_PIN)."
    : LOCKED_NO_PIN;
}
function buildGate(env = process.env) {
  const secret = env.GATE_SECRET || loadFile(path.join(dir, "gate-secret.txt"), () => crypto.randomBytes(32).toString("hex"));
  // Demo hint prints the passcode on the gate page. Laptop: on unless FITBUDDY_PIN_HINT=0. Cloud: off unless FITBUDDY_PIN_HINT=1,
  // because a public URL with the passcode on it lets anyone spend your OpenAI credit.
  const showHint = onWorkers ? env.FITBUDDY_PIN_HINT === "1" : env.FITBUDDY_PIN_HINT !== "0";
  return createGate({
    pin: currentPin(env),
    secret,
    showHint,
    locked: lockedMessage(env),
    limiter: createLimiter(MAX_TRIES, WINDOW_MS, Date.now, onWorkers ? path.join(dir, "gate-tries.json") : null),
  });
}

export default function gate(req, res, next) {
  built ??= buildGate();
  return built(req, res, next);
}
