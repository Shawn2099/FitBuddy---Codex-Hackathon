// FitBuddy on Cloudflare Workers (free plan). The same Express API as the laptop (server/app.js) runs through
// Workers' Node.js HTTP support; the built app (dist/) is served as static assets; data lives in D1.
// Only the paths in wrangler.jsonc "run_worker_first" reach this code; other files are served by Cloudflare directly.
import { httpServerHandler } from "cloudflare:node";
import { createApp } from "../server/app.js";
import { flush, hydrate, readRow, release } from "../server/store.js";
import { uidFromCookie, validUid } from "../server/user.js";
import { setBackgroundRunner, sleep } from "../server/runtime.js";
import { heartbeatSeconds, heartbeatTick, tick } from "../server/push.js";

const PORT = 8787;
let currentEnv = null;

const app = createApp();
// Past the gate and the API: hand the app's pages (/, /index.html, /pet.html) to the static assets.
app.use(async (req, res) => {
  const r = await currentEnv.ASSETS.fetch(new Request(new URL(req.originalUrl, "https://assets.local"), { method: req.method === "HEAD" ? "HEAD" : "GET" }));
  res.status(r.status);
  r.headers.forEach((v, k) => res.setHeader(k, v));
  res.end(Buffer.from(await r.arrayBuffer()));
});
app.listen(PORT);
const node = httpServerHandler({ port: PORT });

// Whose data a request needs: for public link paths (partner page, ChatGPT connector) the link's owner, even when
// the visitor has their own FitBuddy cookie; otherwise the fb_uid cookie.
const TOKEN_PATHS = [
  [/^\/p\/([\w-]{8,128})\/?$/, "partner"],
  [/^\/api\/partner\/([\w-]{8,128})\/(?:status|nudge)$/, "partner"],
  [/^\/mcp\/([\w-]{8,128})\/?$/, "mcp"],
];
async function requestUser(request, env) {
  const { pathname } = new URL(request.url);
  let hit = TOKEN_PATHS.map(([re, kind]) => [re.exec(pathname)?.[1], kind]).find(([t]) => t);
  const bearer = /^Bearer ([\w-]{8,128})$/i.exec(request.headers.get("authorization") ?? "")?.[1];
  if (!hit && bearer && /^\/mcp\/?$/.test(pathname)) hit = [bearer, "mcp"];
  if (hit) {
    const owner = ((await readRow(env.DB, `idx/${hit[1]}/${hit[0]}`)) ?? "").trim();
    return validUid(owner) ? owner : null;
  }
  // No cookie = first visit: the userId middleware makes a new id, and flush writes its rows.
  return uidFromCookie(request.headers.get("cookie"));
}

async function withStore(env, uid, fn) {
  await hydrate(env.DB, uid); // throws without holding uid (hydrate releases on failure), so no release needed here
  try {
    return await fn();
  } finally {
    release(uid);
    await flush(env.DB).catch((err) => console.error("D1 flush failed", err.message));
  }
}

export default {
  async fetch(request, env, ctx) {
    currentEnv = env;
    setBackgroundRunner((p) => ctx.waitUntil(withStore(env, null, () => p).catch((err) => console.warn("[background]", err?.message ?? err))));
    const uid = await requestUser(request, env);
    return withStore(env, uid, () => node.fetch(request, env, ctx));
  },

  // Cron "* * * * *": the daily buddy call (tick) once a minute, and the always-on heartbeat every
  // BUDDY_HEARTBEAT_SEC (default 15 s) within that minute. Waiting costs no CPU time on Workers.
  async scheduled(_event, env, ctx) {
    currentEnv = env;
    const every = heartbeatSeconds();
    const beats = Math.max(1, Math.floor(60 / every));
    ctx.waitUntil(
      (async () => {
        for (let i = 0; i < beats; i++) {
          const started = Date.now();
          await withStore(env, null, async () => {
            if (i === 0) await tick().catch((err) => console.warn("[push] tick failed", err.message));
            await heartbeatTick().catch((err) => console.warn("[push] heartbeat failed", err.message));
          });
          if (i < beats - 1) await sleep(Math.max(0, every * 1000 - (Date.now() - started)));
        }
      })(),
    );
  },
};
