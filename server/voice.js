// Buddy voice: allow-list + custom voice id for GPT-Live sessions, cached voice previews, and server TTS for text-only mode.
// Previews are made on the laptop by server/voice-gen.js (GPT-Live websocket + ffmpeg) and cached as MP3.
// On Cloudflare they are static files (/voice-previews/<voice>.mp3, copied in by tools/cf-deploy.mjs).
// Plain TTS (/say) uses gpt-4o-mini-tts.
import express from "express";
import path from "node:path";
import { readJson } from "./store.js";
import { onWorkers } from "./runtime.js";
import { BAD_KEY, NO_KEY, openaiKey, serverKey } from "./openai-key.js";

export const DEFAULT_PREVIEW_TEXT = "Hey! Time to stand up and stretch for a minute. I'll count with you.";
export const MALAYALI_PREVIEW_TEXT = "Machane, enthaa scene? One minute stand up cheyyu, I'll count with you. Pwoli!";
const NAMED = ["meridian", "vesper", "stone", "nira"];
const TTS_MODEL = () => process.env.OPENAI_TTS_MODEL ?? "gpt-4o-mini-tts";
const CUSTOM = "kochi";
export const ACCENT_LINE = "Speak with a natural Malayali (Kerala) accent; pronounce Malayalam words natively.";
export const MANGLISH_PREVIEW_TEXT = "Machane, enthaa scene? Kurachu neram aayi irikkunnu, alle? Vaa, one minute stand up cheyyam. Njan count cheyyam, onnu, randu, moonu. Pwoli!";
export const MALAYALAM_PREVIEW_TEXT = "മച്ചാനേ, എന്താ സീൻ? കുറച്ചു നേരമായി ഇരിക്കുന്നു, അല്ലേ? വാ, ഒരു മിനിറ്റ് എഴുന്നേറ്റു നിൽക്കാം. ഞാൻ എണ്ണാം: ഒന്ന്, രണ്ട്, മൂന്ന്. പൊളി!";

/** Extra prompt-made voices (data/voice-variants.json: [{key,name,id,prompt}]). */
export function voiceVariants(file = path.resolve("data/voice-variants.json")) {
  const v = readJson(file, []);
  return Array.isArray(v) ? v.filter((x) => x && /^[a-z0-9-]+$/.test(x.key) && typeof x.id === "string" && x.id) : [];
}
export const variantOf = (key) => voiceVariants().find((v) => v.key === key);
export const CUSTOM_VOICE = CUSTOM;

export function customVoice(file = path.resolve("data/voice.json")) {
  const v = readJson(file, null);
  return typeof v?.id === "string" && v.id ? v : null;
}

/** The voice list the app may offer. */
export function voiceOptions() {
  const c = customVoice();
  return [...(c ? [CUSTOM] : []), ...voiceVariants().map((v) => v.key), ...NAMED];
}

export function defaultVoice() {
  return customVoice() ? CUSTOM : "meridian";
}

/** Map a requested voice key to the GPT-Live `audio.output.voice` value. Unknown names fall back to the default. */
export function liveVoice(requested) {
  const c = customVoice();
  const key = voiceOptions().includes(requested) ? requested : defaultVoice();
  const vr = variantOf(key);
  if (vr) return { id: vr.id };
  return key === CUSTOM && c ? { id: c.id } : key;
}

/** Extra instructions that help a custom voice keep its accent. */
export function voiceHint(requested) {
  const c = customVoice();
  const key = voiceOptions().includes(requested) ? requested : defaultVoice();
  const prompt = variantOf(key)?.prompt ?? (key === CUSTOM ? c?.prompt : undefined);
  return prompt ? ` Your voice: ${prompt} ${ACCENT_LINE}` : "";
}

const hits = new Map();
function limiter(max) {
  return (req, res, next) => {
    const now = Date.now();
    const key = req.userId ?? req.headers["cf-connecting-ip"] ?? req.socket?.remoteAddress ?? "local";
    const recent = (hits.get(key) ?? []).filter((t) => now - t < 60_000);
    if (recent.length >= max) return res.status(429).json({ error: "Easy, eda! Too many requests. Try again in a minute." });
    recent.push(now);
    hits.set(key, recent);
    next();
  };
}

function sameOriginOnly(req, res, next) {
  const origin = req.headers.origin;
  try {
    if (origin && new URL(origin).host !== req.headers.host) return res.status(403).json({ error: "Unexpected request origin" });
  } catch {
    return res.status(403).json({ error: "Unexpected request origin" });
  }
  next();
}

function guard(req, res, next) {
  sameOriginOnly(req, res, () => {
    req.openaiKey = openaiKey(req);
    if (!req.openaiKey) return res.status(401).json(NO_KEY);
    next();
  });
}

const say = new Map(); // small LRU of generated cues
const SAY_MAX = 80;
async function tts(text, key = serverKey(), uid = "") {
  const cacheKey = `${uid}|${text}`; // per user: no shared audio, no probing what others had spoken
  const hit = say.get(cacheKey);
  if (hit) {
    say.delete(cacheKey);
    say.set(cacheKey, hit);
    return hit;
  }
  const r = await fetch("https://api.openai.com/v1/audio/speech", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: TTS_MODEL(),
      voice: "ash",
      input: text,
      instructions: "A warm, upbeat young Malayali man from Kochi, Kerala, speaking English with a natural Kerala accent. Friendly gym buddy, casual and quick.",
      response_format: "mp3",
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!r.ok) throw Object.assign(new Error(`tts ${r.status}`), { status: r.status });
  const buf = Buffer.from(await r.arrayBuffer());
  say.set(cacheKey, buf);
  if (say.size > SAY_MAX) say.delete(say.keys().next().value);
  return buf;
}

export function createVoiceRouter() {
  const router = express.Router();
  router.get("/options", (_req, res) => res.json({ voices: voiceOptions(), default: defaultVoice() }));
  router.get("/preview", limiter(12), sameOriginOnly, async (req, res) => {
    const v = String(req.query.voice ?? "");
    if (!voiceOptions().includes(v)) return res.status(400).json({ error: "Unknown voice" });
    // Cloudflare: no ffmpeg or websockets to make one, so serve the MP3 made on the laptop.
    if (onWorkers) return res.redirect(302, `/voice-previews/${encodeURIComponent(v)}.mp3`);
    if (!serverKey()) return res.status(404).json({ error: "No preview for this voice yet" }); // laptop makes previews with its own key
    try {
      const { previewMp3 } = await import("./voice-gen.js");
      res.set("Cache-Control", "public, max-age=86400").type("audio/mpeg").sendFile(await previewMp3(v));
    } catch (err) {
      console.error("Voice preview failed", err.message);
      res.status(502).json({ error: "Voice preview failed" });
    }
  });
  router.post("/say", limiter(40), guard, async (req, res) => {
    const text = String(req.body?.text ?? "").trim();
    if (!text || text.length > 200) return res.status(400).json({ error: "Text must be 1-200 characters" });
    try {
      res.set("Cache-Control", "private, max-age=3600").type("audio/mpeg").send(await tts(text, req.openaiKey, req.userId ?? ""));
    } catch (err) {
      if (err.status === 401) return res.status(401).json(BAD_KEY);
      console.error("Say failed", err.message);
      res.status(502).json({ error: "Speech failed" });
    }
  });
  return router;
}

