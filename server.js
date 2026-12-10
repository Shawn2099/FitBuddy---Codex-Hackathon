// FitBuddy server: serves the Vite app and starts GPT-Live voice sessions. Nothing else lives here.
// GPT-Live WebRTC flow per https://developers.openai.com/api/docs/guides/voice-webrtc (API key never leaves the server).
import fs from "node:fs";
import express from "express";
import https from "node:https";
import ViteExpress from "vite-express";
import qrcode from "qrcode-terminal";
import { lanAddresses, lanCert } from "./lan.js";
import aiRouter from "./server/ai.js";
import syncRouter from "./server/sync.js";
import placesRouter from "./server/places.js";
import { partnerApi, partnerPage } from "./server/partner.js";
import { announce, createMcpRouter, loadToken } from "./server/mcp.js";
import memoryRouter from "./server/memory.js";
import gate, { isTunnelled, pin as gatePin } from "./server/gate.js";
import { buildInstructions, normalizeTone } from "./server/persona.js";
import { drillInstructions } from "./server/drill.js";
import { createPushRouter, startScheduler } from "./server/push.js";
import { createHealthRouter } from "./server/health.js";
import { createVoiceRouter, liveVoice, voiceHint } from "./server/voice.js";

if (fs.existsSync(".env")) process.loadEnvFile(".env");

const PORT = Number(process.env.PORT ?? 3000);
const HTTPS_PORT = Number(process.env.HTTPS_PORT ?? 3443); // 0 turns local-network HTTPS off
const MODEL = process.env.OPENAI_LIVE_MODEL ?? "gpt-live-1.1";
const BACKEND_MODEL = process.env.OPENAI_LIVE_BACKEND ?? "gpt-5.6-terra";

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

const app = express();
app.use(gate); // PIN gate for tunnelled requests; must stay first
app.use("/api/ai", express.json({ limit: "8mb" }), aiRouter);
app.use("/api/memory", express.json({ limit: "256kb" }), memoryRouter);
// ChatGPT app: MCP at /mcp/<secret token> (server/mcp.js) and browser<->server data sync (server/sync.js).
const mcpToken = loadToken();
app.use("/mcp", createMcpRouter(mcpToken));
app.use("/api/sync", syncRouter);
app.use("/api/places", placesRouter);
app.use("/p", partnerPage);
app.use("/api/partner", partnerApi);
if (process.env.NODE_ENV !== "test") setTimeout(() => announce(mcpToken, PORT), 800);
app.use(express.json({ limit: "64kb" }));
app.use("/api/push", createPushRouter());
app.use("/api/voice", createVoiceRouter());
app.use("/api/health-data", createHealthRouter()); // optional Google Health (server/health.js)
if (process.env.NODE_ENV !== "test") startScheduler();

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, voice: Boolean(process.env.OPENAI_API_KEY) });
});

// Public-link passcode, shown in Settings on the laptop only (never through the tunnel).
const isLoopback = (ip = "") => ip === "::1" || ip.startsWith("127.") || ip.startsWith("::ffff:127.");
app.get("/api/share", (req, res) => {
  if (isTunnelled(req.headers) || !isLoopback(req.socket.remoteAddress)) return res.status(404).end();
  res.set("Cache-Control", "no-store").json({ pin: gatePin, url: (process.env.PUBLIC_URL ?? "").replace(/\/+$/, "") || null });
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
  if (!process.env.OPENAI_API_KEY) {
    res.status(503).json({ error: "Voice coach is off: set OPENAI_API_KEY in .env" });
    return;
  }
  try {
    const r = await fetch("https://api.openai.com/v1/live/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        session: {
          model: MODEL,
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
              model: BACKEND_MODEL,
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
    if (!r.ok) {
      console.error("GPT-Live session failed", r.status, body?.error?.message ?? "");
      res.status(r.status).json({ error: "Live session creation failed" });
      return;
    }
    res.status(201).json(body);
  } catch (err) {
    console.error("GPT-Live session error", err);
    res.status(502).json({ error: "Live session creation failed" });
  }
});

if (process.env.NODE_ENV !== "test") {
  ViteExpress.listen(app, PORT, () => {
    console.log(`FitBuddy on this laptop: http://localhost:${PORT}`);
  });
  if (HTTPS_PORT) {
    try {
      const lan = https.createServer(lanCert(), app);
      // Another FitBuddy (or anything) on this port must not take the whole server down.
      lan.on("error", (err) => console.warn(`Local-network HTTPS is off (port ${HTTPS_PORT}): ${err.code || err.message}`));
      lan.listen(HTTPS_PORT, "0.0.0.0", () => {
        const urls = lanAddresses().map((ip) => `https://${ip}:${HTTPS_PORT}`);
        if (!urls.length) return console.log("No Wi-Fi/LAN address found: connect to a network to use FitBuddy on your phone.");
        console.log(`\nOn your phone or any device on this Wi-Fi:\n  ${urls.join("\n  ")}`);
        console.log('(First visit shows "not private": tap Advanced -> Proceed. The camera needs this HTTPS link.)\n');
        qrcode.generate(urls[0], { small: true });
      });
    } catch (err) {
      console.warn("Local-network HTTPS is off:", err.message);
    }
  }
}

export { app };
