// FitBuddy server: serves the Vite app and starts GPT-Live voice sessions. Nothing else lives here.
// GPT-Live WebRTC flow per https://developers.openai.com/api/docs/guides/voice-webrtc (API key never leaves the server).
import fs from "node:fs";
import express from "express";
import https from "node:https";
import ViteExpress from "vite-express";
import qrcode from "qrcode-terminal";
import { lanAddresses, lanCert } from "./lan.js";
import aiRouter from "./server/ai.js";

if (fs.existsSync(".env")) process.loadEnvFile(".env");

const PORT = Number(process.env.PORT ?? 3000);
const HTTPS_PORT = Number(process.env.HTTPS_PORT ?? 3443); // 0 turns local-network HTTPS off
const MODEL = process.env.OPENAI_LIVE_MODEL ?? "gpt-live-1.1";
const VOICE = process.env.OPENAI_LIVE_VOICE ?? "beacon";

const LANGUAGE_RULES = {
  english: "Speak simple, friendly English.",
  manglish:
    "Speak Manglish: English sprinkled with Malayalam words like eda, mone, machane, poli, adipoli, kidu, chaya. Keep it light.",
  malayalam: "Speak simple Malayalam, with English words for exercise names.",
};

export function coachInstructions({ name, language }) {
  const lang = LANGUAGE_RULES[language] ?? LANGUAGE_RULES.manglish;
  return [
    `You are FitBuddy, a cheerful young fitness buddy from Kochi coaching ${name || "the user"} through a short workout.`,
    lang,
    "Replies are spoken mid-exercise: at most 8 words, upbeat, never guilt or shame.",
    "The app sends you rep updates as commentary such as 'rep 7 of 10 · shoulder shrugs · tip: shrug higher'. React briefly to each: praise, count, or pass on the tip.",
    "If the user says they are tired, tell them to slow down and that fewer reps are fine.",
    "If the user mentions pain (not normal effort), tell them to stop and rest, and suggest seeing a professional if it continues. Never diagnose or give medical advice.",
  ].join("\n");
}

const app = express();
app.use("/api/ai", express.json({ limit: "8mb" }), aiRouter);
app.use(express.json({ limit: "64kb" }));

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
  const { sdp, name, language } = req.body ?? {};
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
          instructions: coachInstructions({ name: String(name ?? "").slice(0, 40), language }),
          audio: { output: { voice: VOICE } },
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
