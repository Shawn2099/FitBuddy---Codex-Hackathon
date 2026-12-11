// FitBuddy as a ChatGPT app: an MCP server (streamable HTTP, stateless) with tools and one HTML widget.
// Structure follows the OpenAI Apps SDK docs and openai/openai-apps-sdk-examples (MIT).
// Data comes from server/sync.js (the browser pushes snapshots; logs made here are queued for the browser).
// Each user has their own connector URL /mcp/<token>; data/idx/mcp/<token> says whose data it opens.
import crypto from "node:crypto";
import express from "express";
import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { LOG_ITEMS } from "../src/state/progress.js";
import { LOG_IDS, sameOrigin, syncStoreFor } from "./sync.js";
import { setTokenOwner, userFile, userForToken } from "./user.js";
import { readText, writeText } from "./store.js";
import { WIDGET_HTML } from "./pages.gen.js";
import { onWorkers } from "./runtime.js";

const WIDGET_URI = "ui://widget/fitbuddy-v1.html";
const WIDGET_MIME = "text/html;profile=mcp-app";
const widgetHtml = () => WIDGET_HTML;

/** Secret for a connector URL, kept in `file` (made on first use). */
export function loadToken(file) {
  const t = (readText(file) ?? "").trim();
  if (t.length >= 16) return t;
  const token = crypto.randomBytes(24).toString("base64url");
  writeText(file, token + "\n", { mode: 0o600 });
  return token;
}

export function tokenMatches(given, token) {
  const a = Buffer.from(String(given ?? ""));
  const b = Buffer.from(token);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** This user's connector token (data/users/<uid>/mcp-token.txt), indexed so /mcp/<token> finds them. */
export function userMcpToken(uid) {
  const token = loadToken(userFile(uid, "mcp-token.txt"));
  if (userForToken("mcp", token) !== uid) setTokenOwner("mcp", token, uid);
  return token;
}

const publicBase = (req) =>
  (process.env.PUBLIC_URL ?? "").replace(/\/+$/, "") ||
  `${req?.headers?.["x-forwarded-proto"]?.split(",")[0] ?? (onWorkers ? "https" : req?.protocol) ?? "http"}://${req?.headers?.host ?? "localhost:3000"}`;

const uiMeta = (extra = {}) => ({
  ui: { resourceUri: WIDGET_URI },
  "openai/outputTemplate": WIDGET_URI, // ChatGPT compatibility alias
  ...extra,
});

function result(view, message, extra = {}) {
  return { structuredContent: { ...view, message, ...extra }, content: [{ type: "text", text: message }] };
}

function summary(v) {
  const t = v.today;
  const bits = [`water ${t.water}/${v.waterGoal}`, `chai ${t.chai}`, `snack ${t.snack}`];
  if (t.fruit) bits.push(`fruit ${t.fruit}`);
  if (t.meal) bits.push(`meal ${t.meal}`);
  if (t.walk) bits.push(`walk ${t.walk}`);
  bits.push(`workouts ${t.workouts}`);
  const promise = v.openPromises[0] ? ` Open promise: "${v.openPromises[0].text}".` : "";
  const sync = v.synced ? "" : " (The FitBuddy app has not synced yet, so these counts may be incomplete.)";
  return `Streak ${v.streak} day${v.streak === 1 ? "" : "s"}, level ${v.level} (${v.xp} XP). Today: ${bits.join(", ")}.${promise}${sync}`;
}

/** store: the user's sync store (server/sync.js); the tools read and queue into it. */
export function createMcpServer({ base, store }) {
  const server = new McpServer(
    { name: "fitbuddy", version: "1.0.0" },
    {
      instructions:
        "FitBuddy is the user's personal fitness buddy. Use log_item when they say they drank water, had chai, a snack, fruit, a meal or took a walk. Use get_today for streak/progress questions. Use make_promise for commitments like 'remind me to stretch by 8 pm'. Use start_workout to hand off to the camera workout in the FitBuddy app.",
    },
  );

  server.registerResource("fitbuddy-card", WIDGET_URI, { mimeType: WIDGET_MIME }, async () => ({
    contents: [
      {
        uri: WIDGET_URI,
        mimeType: WIDGET_MIME,
        text: widgetHtml(),
        _meta: {
          ui: {
            prefersBorder: true,
            csp: { resourceDomains: ["https://fonts.googleapis.com", "https://fonts.gstatic.com"], connectDomains: [] },
            ...(process.env.PUBLIC_URL ? { domain: process.env.PUBLIC_URL } : {}),
          },
          "openai/widgetDescription": "FitBuddy card with today's streak, water, chai and snack counts.",
        },
      },
    ],
  }));

  server.registerTool(
    "log_item",
    {
      title: "Log to FitBuddy",
      description: `Use this when the user says they had or did something FitBuddy tracks: ${LOG_IDS.join(", ")}. Example: "log 2 chai". Adds count entries for today.`,
      inputSchema: {
        item: z.enum(LOG_IDS).describe("What to log"),
        count: z.number().int().min(1).max(20).default(1).describe("How many, default 1"),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
      _meta: uiMeta({ "openai/toolInvocation/invoking": "Logging...", "openai/toolInvocation/invoked": "Logged" }),
    },
    async ({ item, count }) => {
      const n = store.queueLog(item, count ?? 1);
      const v = store.view();
      const msg = `Logged ${n} ${LOG_ITEMS[item].label.toLowerCase()}. ${LOG_ITEMS[item].reply}!`;
      return result(v, `${msg} ${summary(v)}`, { link: base, logged: { item, count: n } });
    },
  );

  server.registerTool(
    "get_today",
    {
      title: "FitBuddy today",
      description: "Use this when the user asks about their FitBuddy streak, progress, water, XP, workouts or promises for today.",
      inputSchema: {},
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
      _meta: uiMeta({ "openai/toolInvocation/invoking": "Checking FitBuddy...", "openai/toolInvocation/invoked": "Here is your day" }),
    },
    async () => {
      const v = store.view();
      return result(v, summary(v), { link: base });
    },
  );

  server.registerTool(
    "make_promise",
    {
      title: "Make a promise",
      description: 'Use this when the user commits to something ("I will stretch by 8 pm"). FitBuddy will hold them to it.',
      inputSchema: {
        text: z.string().min(1).max(140).describe("What they promise to do"),
        due: z.string().max(40).optional().describe('When, like "20:00", "8 pm" or an ISO date. Default: in 4 hours'),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
      _meta: uiMeta({ "openai/toolInvocation/invoking": "Saving promise...", "openai/toolInvocation/invoked": "Promise saved" }),
    },
    async ({ text, due }) => {
      const p = store.queuePromise({ text, due });
      const v = store.view();
      return result(v, `Promise saved: "${p.text}" due ${p.due}. FitBuddy will hold you to it.`, { link: base });
    },
  );

  server.registerTool(
    "start_workout",
    {
      title: "Start a workout",
      description: 'Use this when the user wants to work out. mode "desk" is a seated office micro-workout (laptop webcam); "home" is a full-body workout (phone camera). Returns a link that opens FitBuddy.',
      inputSchema: { mode: z.enum(["desk", "home"]).default("desk") },
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
      _meta: uiMeta({ "openai/toolInvocation/invoking": "Getting your workout ready...", "openai/toolInvocation/invoked": "Workout link ready" }),
    },
    async ({ mode }) => {
      const m = mode === "home" ? "home" : "desk";
      const link = `${base}/#/setup?mode=${m}`;
      return result(store.view(), `Open FitBuddy to start your ${m} workout: ${link}`, { link, mode: m });
    },
  );

  return server;
}

const unauthorized = (res) => res.status(401).json({ jsonrpc: "2.0", error: { code: -32001, message: "Unauthorized" }, id: null });

async function handle(req, res) {
  const bearer = /^Bearer (.+)$/i.exec(req.headers.authorization ?? "")?.[1];
  const given = req.params.token ?? bearer;
  const uid = userForToken("mcp", given);
  // The index names the owner; the owner's own token file must still match (revoked or swapped tokens fail).
  if (!uid || !tokenMatches(given, (readText(userFile(uid, "mcp-token.txt")) ?? "").trim())) return unauthorized(res);
  if (req.method !== "POST") {
    res.status(405).set("Allow", "POST").json({ jsonrpc: "2.0", error: { code: -32000, message: "Method not allowed" }, id: null });
    return;
  }
  const server = createMcpServer({ base: publicBase(req), store: syncStoreFor(uid) });
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  res.on("close", () => {
    transport.close();
    server.close();
  });
  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (err) {
    console.error("MCP error", err);
    if (!res.headersSent) res.status(500).json({ jsonrpc: "2.0", error: { code: -32603, message: "Internal error" }, id: null });
  }
}

export function createMcpRouter() {
  const r = express.Router();
  r.use(express.json({ limit: "256kb" }));
  r.all("/", handle);
  r.all("/:token", handle);
  return r;
}

/** GET /api/mcp/url: the caller's own ChatGPT connector URL (keep it secret: it opens their data). */
// A cross-site page can make the browser load this but cannot read the answer, so a missing Origin (typed URL) is fine.
export function mcpUrlRoute(req, res) {
  if (req.headers.origin && !sameOrigin(req)) return res.status(403).json({ error: "Unexpected request origin" });
  res.set("Cache-Control", "no-store").json({ url: `${publicBase(req)}/mcp/${userMcpToken(req.userId)}` });
}

/** Laptop console hint: connector URLs are per user now, so point to the endpoint instead of printing one. */
export function announce(port) {
  const pub = (process.env.PUBLIC_URL ?? "").replace(/\/+$/, "") || `http://localhost:${port}`;
  console.log(`\nChatGPT app: each user's connector URL is at ${pub}/api/mcp/url (open it in the browser that uses FitBuddy).`);
}
