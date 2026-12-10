// Buddy voice: allow-list + custom voice id for GPT-Live sessions, cached voice previews, and server TTS for text-only mode.
// Custom (prompt-generated) voices only work in GPT-Live, so previews run a tiny GPT-Live websocket session
// (the model reads one line, we keep the audio, ffmpeg turns it into MP3). Plain TTS (/say) uses gpt-4o-mini-tts.
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import WebSocket from "ws";

export const DEFAULT_PREVIEW_TEXT = "Hey! Time to stand up and stretch for a minute. I'll count with you.";
export const MALAYALI_PREVIEW_TEXT = "Machane, enthaa scene? One minute stand up cheyyu, I'll count with you. Pwoli!";
const NAMED = ["meridian", "vesper", "stone", "nira"];
const LIVE_MODEL = () => process.env.OPENAI_LIVE_MODEL ?? "gpt-live-1.1";
const TTS_MODEL = () => process.env.OPENAI_TTS_MODEL ?? "gpt-4o-mini-tts";
const DIR = path.resolve("data/voice-previews");
const CUSTOM = "kochi";
export const ACCENT_LINE = "Speak with a natural Malayali (Kerala) accent; pronounce Malayalam words natively.";
export const MANGLISH_PREVIEW_TEXT = "Machane, enthaa scene? Kurachu neram aayi irikkunnu, alle? Vaa, one minute stand up cheyyam. Njan count cheyyam, onnu, randu, moonu. Pwoli!";
export const MALAYALAM_PREVIEW_TEXT = "മച്ചാനേ, എന്താ സീൻ? കുറച്ചു നേരമായി ഇരിക്കുന്നു, അല്ലേ? വാ, ഒരു മിനിറ്റ് എഴുന്നേറ്റു നിൽക്കാം. ഞാൻ എണ്ണാം: ഒന്ന്, രണ്ട്, മൂന്ന്. പൊളി!";

/** Extra prompt-made voices (data/voice-variants.json: [{key,name,id,prompt}]). */
export function voiceVariants(file = path.resolve("data/voice-variants.json")) {
  try {
    const v = JSON.parse(fs.readFileSync(file, "utf8"));
    return Array.isArray(v) ? v.filter((x) => x && /^[a-z0-9-]+$/.test(x.key) && typeof x.id === "string" && x.id) : [];
  } catch {
    return [];
  }
}
const variantOf = (key) => voiceVariants().find((v) => v.key === key);

export function customVoice(file = path.resolve("data/voice.json")) {
  try {
    const v = JSON.parse(fs.readFileSync(file, "utf8"));
    return typeof v.id === "string" && v.id ? v : null;
  } catch {
    return null;
  }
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
    const key = req.ip ?? "local";
    const recent = (hits.get(key) ?? []).filter((t) => now - t < 60_000);
    if (recent.length >= max) return res.status(429).json({ error: "Easy, eda! Too many requests. Try again in a minute." });
    recent.push(now);
    hits.set(key, recent);
    next();
  };
}

function guard(req, res, next) {
  const origin = req.headers.origin;
  try {
    if (origin && new URL(origin).host !== req.headers.host) return res.status(403).json({ error: "Unexpected request origin" });
  } catch {
    return res.status(403).json({ error: "Unexpected request origin" });
  }
  if (!process.env.OPENAI_API_KEY) return res.status(503).json({ error: "Voice is off: set OPENAI_API_KEY in .env" });
  next();
}

function pcmToMp3(pcm) {
  return new Promise((resolve, reject) => {
    const ff = spawn("ffmpeg", ["-v", "error", "-f", "s16le", "-ar", "24000", "-ac", "1", "-i", "pipe:0", "-af", "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-18:TP=-2", "-ar", "24000", "-b:a", "64k", "-f", "mp3", "pipe:1"]);
    const out = [];
    ff.stdout.on("data", (d) => out.push(d));
    ff.on("error", reject);
    ff.on("close", (code) => (code === 0 ? resolve(Buffer.concat(out)) : reject(new Error(`ffmpeg exit ${code}`))));
    ff.stdin.on("error", () => {});
    ff.stdin.end(pcm);
  });
}

const peak = (buf) => {
  let m = 0;
  for (let i = 0; i + 1 < buf.length; i += 2) m = Math.max(m, Math.abs(buf.readInt16LE(i)));
  return m;
};

/** Raw PCM16 24 kHz of a TTS voice asking the buddy to repeat a line (GPT-Live only answers to audio, so we "speak" to it). Cached on disk. */
async function askClip(text) {
  const file = path.join(DIR, `.ask-${Buffer.from(text).toString("base64url").slice(0, 24)}.pcm`);
  if (fs.existsSync(file)) return fs.readFileSync(file);
  fs.mkdirSync(DIR, { recursive: true });
  const r = await fetch("https://api.openai.com/v1/audio/speech", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: TTS_MODEL(), voice: "alloy", input: `${text.startsWith("Please say") ? text : `Please repeat this sentence exactly, word for word: ${text}`}`, response_format: "pcm" }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!r.ok) throw new Error(`tts ${r.status}`);
  const pcm = Buffer.from(await r.arrayBuffer());
  fs.writeFileSync(file, pcm);
  return pcm;
}

/** One short GPT-Live session: we play a spoken "please repeat this line" and keep the buddy's audio. Resolves with raw PCM16 24 kHz. */
export async function liveSpeech(voiceKey, text, timeoutMs = 40_000, opts = {}) {
  const ask = await askClip(opts.malayalam ? "Please say your Malayalam line now." : text);
  return new Promise((resolve, reject) => {
    const ws = new WebSocket("wss://api.openai.com/v1/live/sessions", { headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` } });
    const chunks = [];
    let heard = false;
    let lastLoud = 0;
    let done = false;
    let feeder;
    const finish = (err) => {
      if (done) return;
      done = true;
      clearInterval(feeder);
      clearTimeout(hard);
      try {
        ws.close();
      } catch {
        /* closed */
      }
      const pcm = Buffer.concat(chunks);
      if (heard && pcm.length > 24000) resolve(pcm);
      else reject(err ?? new Error("no audio"));
    };
    const hard = setTimeout(() => finish(new Error("timeout")), timeoutMs);
    ws.on("open", () => {
      ws.send(
        JSON.stringify({
          type: "session.start",
          session: {
            model: LIVE_MODEL(),
            instructions: `You are a voice preview. When the user asks you to repeat a sentence, say exactly that sentence in a natural friendly tone, with no extra words.${opts.malayalam ? ` When the user asks, speak this Malayalam line fully in Malayalam, exactly as written: ${text}` : ""}${voiceHint(voiceKey)}`,
            audio: { format: { type: "audio/pcm", rate: 24000 }, output: { voice: liveVoice(voiceKey) } },
          },
        }),
      );
    });
    ws.on("message", (data) => {
      let ev;
      try {
        ev = JSON.parse(data.toString());
      } catch {
        return;
      }
      if (ev.type === "session.started") {
        // Stream the request at real-time pace, then silence so the turn ends.
        const pcm = Buffer.concat([Buffer.alloc(9600), ask, Buffer.alloc(48000)]);
        let off = 0;
        feeder = setInterval(() => {
          if (off >= pcm.length) return clearInterval(feeder);
          ws.send(JSON.stringify({ type: "session.input_audio.append", audio: pcm.subarray(off, off + 4800).toString("base64") }));
          off += 4800;
        }, 100);
      } else if (ev.type === "session.output_audio.delta") {
        const b = Buffer.from(ev.delta, "base64");
        const loud = peak(b) > 300;
        const now = Date.now();
        if (loud) {
          heard = true;
          lastLoud = now;
        }
        if (heard) chunks.push(b);
        if (heard && now - lastLoud > 1500) finish(); // line is over
      } else if (ev.type === "error") {
        finish(new Error(ev.error?.message ?? "live error"));
      }
    });
    ws.on("error", (e) => finish(e));
    ws.on("close", () => finish(new Error("closed")));
  });
}

export async function previewMp3(voiceKey) {
  const file = path.join(DIR, `${voiceKey}.mp3`);
  if (fs.existsSync(file)) return file;
  fs.mkdirSync(DIR, { recursive: true });
  const text = variantOf(voiceKey) ? MANGLISH_PREVIEW_TEXT : voiceKey === CUSTOM ? MALAYALI_PREVIEW_TEXT : DEFAULT_PREVIEW_TEXT;
  fs.writeFileSync(file, await pcmToMp3(await liveSpeech(voiceKey, text)));
  return file;
}

const say = new Map(); // small LRU of generated cues
const SAY_MAX = 80;
async function tts(text) {
  const hit = say.get(text);
  if (hit) {
    say.delete(text);
    say.set(text, hit);
    return hit;
  }
  const r = await fetch("https://api.openai.com/v1/audio/speech", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: TTS_MODEL(),
      voice: "ash",
      input: text,
      instructions: "A warm, upbeat young Malayali man from Kochi, Kerala, speaking English with a natural Kerala accent. Friendly gym buddy, casual and quick.",
      response_format: "mp3",
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!r.ok) throw new Error(`tts ${r.status}`);
  const buf = Buffer.from(await r.arrayBuffer());
  say.set(text, buf);
  if (say.size > SAY_MAX) say.delete(say.keys().next().value);
  return buf;
}

export function createVoiceRouter() {
  const router = express.Router();
  router.get("/options", (_req, res) => res.json({ voices: voiceOptions(), default: defaultVoice() }));
  router.get("/preview", limiter(12), guard, async (req, res) => {
    const v = String(req.query.voice ?? "");
    if (!voiceOptions().includes(v)) return res.status(400).json({ error: "Unknown voice" });
    try {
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
      res.set("Cache-Control", "private, max-age=3600").type("audio/mpeg").send(await tts(text));
    } catch (err) {
      console.error("Say failed", err.message);
      res.status(502).json({ error: "Speech failed" });
    }
  });
  return router;
}

/** Preview where the buddy speaks fully in Malayalam (script text). Saved as <key>-ml.mp3. */
export async function previewMalayalamMp3(voiceKey) {
  const file = path.join(DIR, `${voiceKey}-ml.mp3`);
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(file, await pcmToMp3(await liveSpeech(voiceKey, MALAYALAM_PREVIEW_TEXT, 40_000, { malayalam: true })));
  return file;
}
