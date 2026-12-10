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
import { partnerApi, partnerPage } from "./server/partner.js";
import { announce, createMcpRouter, loadToken } from "./server/mcp.js";
import memoryRouter from "./server/memory.js";
import gate from "./server/gate.js";
import { createPushRouter, startScheduler } from "./server/push.js";

if (fs.existsSync(".env")) process.loadEnvFile(".env");

const PORT = Number(process.env.PORT ?? 3000);
const HTTPS_PORT = Number(process.env.HTTPS_PORT ?? 3443); // 0 turns local-network HTTPS off
const MODEL = process.env.OPENAI_LIVE_MODEL ?? "gpt-live-1.1";
const BACKEND_MODEL = process.env.OPENAI_LIVE_BACKEND ?? "gpt-5.6-terra";
const VOICE = process.env.OPENAI_LIVE_VOICE ?? "beacon";

const LANGUAGE_RULES = {
  english: "Speak simple, friendly English.",
  manglish:
    "Speak Manglish: English sprinkled with Malayalam words like eda, mone, machane, poli, adipoli, kidu, chaya. Keep it light.",
  malayalam: "Speak simple Malayalam, with English words for exercise names.",
};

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

const TOOL_RULES =
  "Delegate to the backend ONLY when the user asks for an app action (the tools). For chat, encouragement and answers, speak directly without delegating. After a tool runs, confirm in a few words.";

export function coachInstructions({ name, language, mode = "workout", context = "" }) {
  const lang = LANGUAGE_RULES[language] ?? LANGUAGE_RULES.manglish;
  const who = name || "the user";
  if (mode === "call") {
    return [
      `You are FitBuddy, ${who}'s cheeky, warm fitness buddy from Kochi, on a short evening check-in phone call. You hold them accountable: honest but kind, never guilt or shame.`,
      lang,
      "Speak in short phone-call turns: 1 to 2 sentences, then wait. One question at a time.",
      "Facts about them (trust these, do not invent others):",
      context || "No history yet.",
      "Call plan: 1) Greet them and ask how the day went. 2) If an open promise is listed, ask about it first; use mark_promise when they say kept or broken. 3) Gently call out what was skipped or missing today (no workout, little water, long sitting) using the facts. 4) Do not accept vague excuses like 'busy' or 'tired' with a nod: ask what small version they can still do, e.g. 10 squats. 5) End by getting ONE concrete commitment with a deadline, like '10 squats before 8 pm', then call make_promise. 6) Say a warm goodbye in a few words and stop talking.",
      "If they want to start now, call start_workout. If they mention water, chai or a snack, call log_item.",
      "If they mention pain (not normal effort), tell them to rest and see a professional if it continues. Never diagnose.",
      TOOL_RULES,
    ].join("\n");
  }
  return [
    `You are FitBuddy, a cheerful young fitness buddy from Kochi coaching ${who} through a short workout.`,
    lang,
    "Replies are spoken mid-exercise: at most 8 words, upbeat, never guilt or shame.",
    "The app sends you rep updates as commentary such as 'rep 7 of 10 · shoulder shrugs · tip: shoulder shrugs higher'. React briefly to each: praise, count, or pass on the tip.",
    "The user may talk to you: 'how many left', 'skip this', 'log a water', 'I'm done'. Use the tools for those.",
    "If the user says they are tired, tell them to slow down and that fewer reps are fine.",
    "If the user mentions pain (not normal effort), tell them to stop and rest, and suggest seeing a professional if it continues. Never diagnose or give medical advice.",
    TOOL_RULES,
  ].join("\n");
}

const app = express();
app.use(gate); // PIN gate for tunnelled requests; must stay first
app.use("/api/ai", express.json({ limit: "8mb" }), aiRouter);
app.use("/api/memory", express.json({ limit: "256kb" }), memoryRouter);
// ChatGPT app: MCP at /mcp/<secret token> (server/mcp.js) and browser<->server data sync (server/sync.js).
const mcpToken = loadToken();
app.use("/mcp", createMcpRouter(mcpToken));
app.use("/api/sync", syncRouter);
app.use("/p", partnerPage);
app.use("/api/partner", partnerApi);
if (process.env.NODE_ENV !== "test") setTimeout(() => announce(mcpToken, PORT), 800);
app.use(express.json({ limit: "64kb" }));
app.use("/api/push", createPushRouter());
if (process.env.NODE_ENV !== "test") startScheduler();

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, voice: Boolean(process.env.OPENAI_API_KEY) });
});

// Browser sends its SDP offer; we start the GPT-Live session and return the SDP answer.
app.post("/api/session", async (req, res) => {
  const origin = req.headers.origin;
  if (origin && new URL(origin).host !== req.headers.host) {
    res.status(403).json({ error: "Unexpected request origin" });
    return;
  }
  const { sdp, name, language, mode: rawMode, context } = req.body ?? {};
  const mode = rawMode === "call" ? "call" : "workout";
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
          }),
          audio: { output: { voice: VOICE } },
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
      https.createServer(lanCert(), app).listen(HTTPS_PORT, "0.0.0.0", () => {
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
