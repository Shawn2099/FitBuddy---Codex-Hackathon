// FitBuddy API (Express): voice sessions, AI, sync, ChatGPT MCP, push, partner, places, health.
// GPT-Live WebRTC flow per https://developers.openai.com/api/docs/guides/voice-webrtc (API key never leaves the server).
// Runs on Node (server.js) and on Cloudflare Workers (worker/index.js); keep it free of timers and disk access.
import express from "express";
import aiRouter from "./ai.js";
import syncRouter from "./sync.js";
import placesRouter from "./places.js";
import { partnerApi, partnerPage } from "./partner.js";
import { createMcpRouter, mcpUrlRoute } from "./mcp.js";
import memoryRouter from "./memory.js";
import gate, { currentPin, isTunnelled } from "./gate.js";
import { userId } from "./user.js";
import { buildInstructions, normalizeTone } from "./persona.js";
import { drillInstructions } from "./drill.js";
import { createPushRouter } from "./push.js";
import { createHealthRouter } from "./health.js";
import { createVoiceRouter, liveVoice, voiceHint } from "./voice.js";
import { BAD_KEY, NO_KEY, checkKey, openaiKey, redact, requireKey, serverKey } from "./openai-key.js";

const LOG_ITEM_NAMES = ["water", "chai", "snack", "fruit", "meal", "walk"];

// Function tools for the GPT-Live backend (Responses delegation). The browser runs them and returns the result.
// Delegation + function_call_output flow per https://developers.openai.com/api/docs/guides/live-delegation (adapted from openai/openai-realtime-agents, MIT).
const fn = (name, description, properties = {}, required = []) => ({
  type: "function",
  name,
  description,
  parameters: { type: "object", properties, required, additionalProperties: false },
});
const LOG_ITEM_TOOL = fn(
  "log_item",
  "Log something the user just had or did, in the FitBuddy app.",
  { item: { type: "string", enum: LOG_ITEM_NAMES } },
  ["item"],
);
export const TOOLS = {
  drill: [fn("end_drill", "End the live drill now and show the summary. Use when the user says stop, or is in pain or too tired.")],
  workout: [
    fn("reps_left", "How many reps are left in the current exercise and in the whole workout."),
    fn("skip_exercise", "Skip the current exercise and move to the next one. Use when the user says skip, or is too tired or in pain for it."),
    LOG_ITEM_TOOL,
    fn("end_workout", "Finish the workout now and show the summary. Use when the user wants to stop."),
  ],
  call: [
    fn(
      "make_promise",
      "Save ONE concrete commitment the user just made, with a deadline.",
      {
        text: { type: "string", description: "What they will do, e.g. '10 squats'" },
        due: { type: "string", description: "Deadline as 24h clock time today, e.g. '20:00'" },
      },
      ["text", "due"],
    ),
    fn(
      "mark_promise",
      "Record whether an earlier promise was kept or broken, using its id from the context.",
      { id: { type: "string" }, status: { type: "string", enum: ["kept", "broken"] } },
      ["id", "status"],
    ),
    LOG_ITEM_TOOL,
    fn(
      "start_workout",
      "Take the user to start a workout right after the call. Only when they agree to do one now.",
      { mode: { type: "string", enum: ["desk", "home"] } },
      ["mode"],
    ),
  ],
};

export function coachInstructions({ name, language, mode = "workout", context = "", tone }) {
  if (mode === "drill") return drillInstructions({ name, language, context, tone });
  return buildInstructions(mode, { name, language, context, tone });
}

/** The whole API. No listening, timers or dev server here: server.js (laptop) and worker/index.js (Cloudflare) add those. */
export function createApp() {
  const app = express();
  app.use(gate); // PIN gate for tunnelled / Cloudflare requests; must stay first
  app.use(userId); // req.userId from the fb_uid cookie (made on first visit): whose data this request touches
  app.use("/api/ai", express.json({ limit: "8mb" }), aiRouter);
  app.use("/api/memory", express.json({ limit: "256kb" }), memoryRouter);
  // ChatGPT app: MCP at /mcp/<secret token> (server/mcp.js) and browser<->server data sync (server/sync.js).
  app.use("/mcp", createMcpRouter());
  app.get("/api/mcp/url", mcpUrlRoute);
  app.use("/api/sync", syncRouter);
  app.use("/api/places", placesRouter);
  app.use("/p", partnerPage);
  app.use("/api/partner", partnerApi);
  app.use(express.json({ limit: "64kb" }));
  app.use("/api/push", createPushRouter());
  app.use("/api/voice", createVoiceRouter());
  app.use("/api/health-data", createHealthRouter()); // optional Google Health (server/health.js)

  app.get("/api/health", (_req, res) => {
    // serverKey: this server has its own OpenAI key (laptop .env). Otherwise each user brings theirs (Settings).
    res.json({ ok: true, voice: Boolean(serverKey()), serverKey: Boolean(serverKey()) });
  });

  // Settings "Check key": is the user's OpenAI key accepted? Never echoes the key.
  const sameOriginOnly = (req, res, next) => {
    const origin = req.headers.origin;
    try {
      if (origin && new URL(origin).host !== req.headers.host) return res.status(403).json({ error: "Unexpected request origin" });
    } catch {
      return res.status(403).json({ error: "Unexpected request origin" });
    }
    next();
  };
  app.get("/api/key/check", sameOriginOnly, requireKey, (req, res) => {
    res.set("Cache-Control", "no-store");
    return checkKey(req, res);
  });

  // Public-link passcode, shown in Settings on the laptop only (never through the tunnel).
  const isLoopback = (ip = "") => ip === "::1" || ip.startsWith("127.") || ip.startsWith("::ffff:127.");
  app.get("/api/share", (req, res) => {
    if (isTunnelled(req.headers) || !isLoopback(req.socket.remoteAddress)) return res.status(404).end();
    res.set("Cache-Control", "no-store").json({ pin: currentPin(), url: (process.env.PUBLIC_URL ?? "").replace(/\/+$/, "") || null });
  });

  // Browser sends its SDP offer; we start the GPT-Live session and return the SDP answer.
  app.post("/api/session", async (req, res) => {
    const origin = req.headers.origin;
    if (origin && new URL(origin).host !== req.headers.host) {
      res.status(403).json({ error: "Unexpected request origin" });
      return;
    }
    const { sdp, name, language, mode: rawMode, context, tone, voice } = req.body ?? {};
    const mode = rawMode === "call" || rawMode === "drill" ? rawMode : "workout";
    if (typeof sdp !== "string" || !sdp.trim()) {
      res.status(400).json({ error: "An SDP offer is required" });
      return;
    }
    const key = openaiKey(req);
    if (!key) {
      res.status(401).json(NO_KEY);
      return;
    }
    try {
      const r = await fetch("https://api.openai.com/v1/live/sessions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          session: {
            model: process.env.OPENAI_LIVE_MODEL ?? "gpt-live-1.1",
            instructions: coachInstructions({
              name: String(name ?? "").slice(0, 40),
              language,
              mode,
              context: String(context ?? "").slice(0, 4000),
              tone: normalizeTone(tone),
            }) + voiceHint(voice),
            audio: { output: { voice: liveVoice(voice) } },
            delegation: {
              type: "responses",
              responses: {
                model: process.env.OPENAI_LIVE_BACKEND ?? "gpt-5.6-terra",
                instructions:
                  "You run FitBuddy app actions for a voice buddy. Call exactly the tool the user asked for, then reply with one short factual sentence of the result.",
                tools: TOOLS[mode],
                tool_choice: "auto",
              },
            },
            // The call buddy speaks first, without waiting for the user.
            ...(mode === "call"
              ? {
                  input: [
                    {
                      type: "message",
                      role: "developer",
                      content: [{ type: "input_text", text: "The user just picked up. Greet them now in one short line, ask how the day went, then pause and listen." }],
                    },
                  ],
                }
              : {}),
          },
          transport: { type: "webrtc", sdp },
        }),
      });
      const body = await r.json().catch(() => ({}));
      if (r.status === 401) {
        res.status(401).json(BAD_KEY);
        return;
      }
      if (!r.ok) {
        console.error("GPT-Live session failed", r.status, redact(body?.error?.message));
        res.status(r.status).json({ error: "Live session creation failed" });
        return;
      }
      res.status(201).json(body);
    } catch (err) {
      console.error("GPT-Live session error", redact(err?.message));
      res.status(502).json({ error: "Live session creation failed" });
    }
  });
  return app;
}
