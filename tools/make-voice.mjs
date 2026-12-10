// One-off: create the buddy's custom GPT-Live voice and save its id to data/voice.json.
//   node tools/make-voice.mjs [--force]                       voice from a text description (prompt-to-voice)
//   node tools/make-voice.mjs --prompt "<text>" --name "<label>" --key <slug> [--script-hint "<sample speech>"]
//                                                              variant saved to data/voice-variants.json (voice.json untouched)
//   node tools/make-voice.mjs --from-recording sample.wav --consent consent.wav [--lang en] [--force]
// Reads OPENAI_API_KEY from the environment or .env; never prints it. See the custom voices guide:
// https://developers.openai.com/api/docs/guides/custom-voices
import fs from "node:fs";
import path from "node:path";

if (fs.existsSync(".env")) process.loadEnvFile(".env");
const key = process.env.OPENAI_API_KEY;
if (!key) {
  console.error("OPENAI_API_KEY is not set");
  process.exit(1);
}
const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const file = "data/voice.json";
const variantPrompt = opt("--prompt");
if (!variantPrompt && fs.existsSync(file) && !args.includes("--force")) {
  console.log("data/voice.json already exists; pass --force to create another voice");
  process.exit(0);
}

export const VOICE_PROMPT =
  "A young Malayali man from Thrissur or Kochi, Kerala, in his late 20s. Natural Malayali-English (Manglish) accent with Kerala intonation and rhythm, soft retroflex consonants and a slight sing-song Kerala cadence. Mid-range pitch, smooth warm timbre, moderate vocal effort, an easy conversational pace. Warm, friendly, upbeat gym-buddy energy; casual, not formal.";

const auth = { Authorization: `Bearer ${key}` };
const MIME = { ".wav": "audio/x-wav", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".aac": "audio/aac", ".flac": "audio/flac", ".webm": "audio/webm", ".mp4": "audio/mp4", ".m4a": "audio/mp4" };
const blobOf = (p) => new Blob([fs.readFileSync(p)], { type: MIME[path.extname(p).toLowerCase()] ?? "application/octet-stream" });
async function call(url, init) {
  const r = await fetch(url, init);
  const body = await r.json().catch(() => ({}));
  if (!r.ok) {
    console.error("Request failed", r.status, body?.error?.message ?? "");
    process.exit(1);
  }
  return body;
}

if (variantPrompt) {
  const vkey = (opt("--key") ?? "").replace(/[^a-z0-9-]/g, "");
  const vname = opt("--name") ?? vkey;
  if (!vkey) {
    console.error("--prompt needs --key <slug>");
    process.exit(1);
  }
  const vfile = "data/voice-variants.json";
  const list = fs.existsSync(vfile) ? JSON.parse(fs.readFileSync(vfile, "utf8")) : [];
  if (list.some((v) => v.key === vkey) && !args.includes("--force")) {
    console.log(`variant ${vkey} already exists; pass --force to create another`);
    process.exit(0);
  }
  const hint = opt("--script-hint");
  const made = await call("https://api.openai.com/v1/audio/voices", {
    method: "POST",
    headers: { ...auth, "Content-Type": "application/json" },
    body: JSON.stringify({ type: "prompt", name: vname, prompt: variantPrompt, model: "auto", ...(hint ? { script_hint: hint } : {}) }),
  });
  const next = [...list.filter((v) => v.key !== vkey), { key: vkey, name: vname, id: made.id, prompt: variantPrompt, ...(hint ? { script_hint: hint } : {}) }];
  fs.writeFileSync(vfile, JSON.stringify(next, null, 2));
  console.log("Created variant", vkey, made.id, "->", vfile);
  process.exit(0);
}

let voice;
const sample = opt("--from-recording");
if (sample) {
  const consent = opt("--consent");
  if (!consent || !fs.existsSync(sample) || !fs.existsSync(consent)) {
    console.error("Need --from-recording <sample audio> and --consent <consent audio> (existing files)");
    process.exit(1);
  }
  const cf = new FormData();
  cf.set("name", "kochi_buddy_consent");
  cf.set("language", opt("--lang") ?? "en");
  cf.set("recording", blobOf(consent), path.basename(consent));
  const c = await call("https://api.openai.com/v1/audio/voice_consents", { method: "POST", headers: auth, body: cf });
  const vf = new FormData();
  vf.set("name", "Kochi buddy");
  vf.set("audio_sample", blobOf(sample), path.basename(sample));
  vf.set("consent", c.id);
  voice = await call("https://api.openai.com/v1/audio/voices", { method: "POST", headers: auth, body: vf });
  voice.source = "recording";
} else {
  voice = await call("https://api.openai.com/v1/audio/voices", {
    method: "POST",
    headers: { ...auth, "Content-Type": "application/json" },
    body: JSON.stringify({ type: "prompt", name: "Kochi buddy", prompt: VOICE_PROMPT, model: "auto" }),
  });
  voice.source = "prompt";
}
fs.mkdirSync("data", { recursive: true });
fs.writeFileSync(file, JSON.stringify({ id: voice.id, name: "Kochi buddy", source: voice.source, prompt: voice.source === "prompt" ? VOICE_PROMPT : undefined, created_at: voice.created_at }, null, 2));
console.log("Created voice", voice.id, "->", file);
