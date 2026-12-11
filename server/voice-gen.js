// Laptop-only voice preview maker: a tiny GPT-Live websocket session reads one line in the chosen voice,
// and ffmpeg turns the audio into MP3 under data/voice-previews/. Not used on Cloudflare (see voice.js).
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import WebSocket from "ws";
import { CUSTOM_VOICE as CUSTOM, DEFAULT_PREVIEW_TEXT, MALAYALAM_PREVIEW_TEXT, MALAYALI_PREVIEW_TEXT, MANGLISH_PREVIEW_TEXT, liveVoice, variantOf, voiceHint } from "./voice.js";

const LIVE_MODEL = () => process.env.OPENAI_LIVE_MODEL ?? "gpt-live-1.1";
const TTS_MODEL = () => process.env.OPENAI_TTS_MODEL ?? "gpt-4o-mini-tts";
const DIR = path.resolve("data/voice-previews");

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

/** Preview where the buddy speaks fully in Malayalam (script text). Saved as <key>-ml.mp3. */
export async function previewMalayalamMp3(voiceKey) {
  const file = path.join(DIR, `${voiceKey}-ml.mp3`);
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(file, await pcmToMp3(await liveSpeech(voiceKey, MALAYALAM_PREVIEW_TEXT, 40_000, { malayalam: true })));
  return file;
}
