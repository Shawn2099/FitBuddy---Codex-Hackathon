// PIN gate for requests that arrive through the public Cloudflare tunnel.
// Localhost and LAN requests (no cf-* headers) are never gated.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import express from "express";

const COOKIE = "fb_gate";
const MAX_TRIES = 5;
const WINDOW_MS = 10 * 60 * 1000;
const EXEMPT = ["/mcp", "/api/health", "/p/", "/api/partner/"];

export const isTunnelled = (headers) => Boolean(headers["cf-connecting-ip"] || headers["cf-ray"]);

export function isExempt(p) {
  if (p === "/__gate") return true;
  return EXEMPT.some((e) => (e.endsWith("/") ? p.startsWith(e) : p === e || p.startsWith(e + "/")));
}

export const sign = (secret) => crypto.createHmac("sha256", secret).update("ok").digest("hex");

export function safeEqual(a, b) {
  const ha = crypto.createHash("sha256").update(String(a)).digest();
  const hb = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export function verifyCookie(header, secret) {
  const m = String(header || "").match(new RegExp(`(?:^|;\\s*)${COOKIE}=([0-9a-f]+)`));
  return Boolean(m) && safeEqual(m[1], sign(secret));
}

export function createLimiter(max = MAX_TRIES, windowMs = WINDOW_MS, now = Date.now) {
  const hits = new Map();
  const recent = (ip) => {
    const t = now();
    const list = (hits.get(ip) || []).filter((x) => t - x < windowMs);
    hits.set(ip, list);
    return list;
  };
  return {
    blocked: (ip) => recent(ip).length >= max,
    fail: (ip) => recent(ip).push(now()),
    reset: (ip) => hits.delete(ip),
  };
}

export const safeNext = (n) => (typeof n === "string" && /^\/(?![/\\])/.test(n) ? n : "/");

function loadFile(file, make) {
  try {
    const v = fs.readFileSync(file, "utf8").trim();
    if (v) return v;
  } catch { /* create below */ }
  const v = make();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, v + "\n", { mode: 0o600 });
  return v;
}

export function loadPin(dir = "data", env = process.env) {
  if (/^\d{4,8}$/.test(env.FITBUDDY_PIN || "")) return env.FITBUDDY_PIN;
  return loadFile(path.join(dir, "pin.txt"), () => String(crypto.randomInt(0, 1e6)).padStart(6, "0"));
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export function gatePage({ next = "/", error = "", title = "Enter the FitBuddy passcode" } = {}) {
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
.err{color:#c0392b;font-weight:600;margin:12px 0 0;font-size:14px}
</style></head><body><main>
<div class="buddy" aria-hidden="true"><i></i><i></i><b></b></div>
<h1>${esc(title)}</h1><p>Ask the person who shared this link.</p>
${error ? "" : `<form method="post" action="/__gate"><input type="hidden" name="next" value="${esc(next)}">
<input name="pin" type="password" inputmode="numeric" pattern="[0-9]*" autocomplete="one-time-code" maxlength="8" autofocus required aria-label="Passcode">
<button type="submit">Let me in</button></form>`}
${error ? `<p class="err">${esc(error)}</p>` : ""}
</main></body></html>`;
}

export function createGate({ pin, secret, limiter = createLimiter() }) {
  const token = sign(secret);
  const router = express.Router();
  router.post("/__gate", express.urlencoded({ extended: false, limit: "2kb" }), (req, res) => {
    const ip = req.headers["cf-connecting-ip"] || req.ip;
    if (limiter.blocked(ip)) {
      return res.status(429).type("html").send(gatePage({ title: "Too many tries", error: "Too many tries, wait a bit." }));
    }
    const next = safeNext(req.body?.next);
    if (!safeEqual(req.body?.pin ?? "", pin)) {
      limiter.fail(ip);
      return res.status(401).type("html").send(gatePage({ next, error: "" }).replace("</main>", `<p class="err">Wrong passcode, try again.</p></main>`));
    }
    limiter.reset(ip);
    res.setHeader("Set-Cookie", `${COOKIE}=${token}; HttpOnly; Secure; SameSite=Lax; Max-Age=${30 * 86400}; Path=/`);
    res.redirect(303, next);
  });
  router.use((req, res, next) => {
    if (!isTunnelled(req.headers) || isExempt(req.path) || verifyCookie(req.headers.cookie, secret)) return next();
    res.setHeader("Cache-Control", "no-store");
    if (req.method === "GET" && String(req.headers.accept || "").includes("text/html")) {
      return res.status(200).type("html").send(gatePage({ next: req.originalUrl }));
    }
    res.status(401).json({ error: "passcode required" });
  });
  return router;
}

const dir = path.resolve("data");
const pin = loadPin(dir);
const secret = loadFile(path.join(dir, "gate-secret.txt"), () => crypto.randomBytes(32).toString("hex"));
if (process.env.NODE_ENV !== "test") console.log(`Passcode for the public link: ${pin}`);

export default createGate({ pin, secret });
