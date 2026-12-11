// OpenAI text, vision and image endpoints under /api/ai (meal snap, daily verdict, proof card).
// The API key stays on the server. Responses API + strict JSON schema for structured output;
// Images API (b64_json) for the proof poster.
import crypto from "node:crypto";
import express from "express";
import { normalizeTone, personaLine } from "./persona.js";
import { BAD_KEY, NO_KEY, openaiKey, redact, serverKey } from "./openai-key.js";

const router = express.Router();
export default router;

const TEXT_MODEL = () => process.env.OPENAI_TEXT_MODEL ?? "gpt-6.2-sol";
const VISION_MODEL = () => process.env.OPENAI_VISION_MODEL ?? TEXT_MODEL();
const IMAGE_MODEL = () => process.env.OPENAI_IMAGE_MODEL ?? "gpt-image-2.5-flare";
const TEXT_TIMEOUT_MS = 40_000;
const IMAGE_TIMEOUT_MS = 60_000;
const FUTURE_TIMEOUT_MS = 120_000;
const RATE_LIMIT = 20; // requests per minute per client
const MAX_IMAGE_CHARS = 6_000_000; // ~4.5 MB of JPEG as a data URL

// --- tiny in-memory rate limiter -------------------------------------------------
const hits = new Map();
function rateLimit(req, res, next) {
  const now = Date.now();
  const key = req.userId ?? req.headers["cf-connecting-ip"] ?? req.socket?.remoteAddress ?? "local";
  const recent = (hits.get(key) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= RATE_LIMIT) {
    res.status(429).json({ error: "Easy, eda! Too many requests. Try again in a minute." });
    return;
  }
  recent.push(now);
  hits.set(key, recent);
  next();
}

function guard(req, res, next) {
  const origin = req.headers.origin;
  try {
    if (origin && new URL(origin).host !== req.headers.host) {
      res.status(403).json({ error: "Unexpected request origin" });
      return;
    }
  } catch {
    res.status(403).json({ error: "Unexpected request origin" });
    return;
  }
  req.openaiKey = openaiKey(req);
  if (!req.openaiKey) {
    res.status(401).json(NO_KEY);
    return;
  }
  next();
}

router.use(rateLimit);

async function openai(path, body, timeoutMs, key = serverKey()) {
  const r = await fetch(`https://api.openai.com/v1/${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const json = await r.json().catch(() => ({}));
  if (!r.ok) {
    const err = new Error(json?.error?.message ?? `OpenAI ${r.status}`);
    err.status = r.status;
    throw err;
  }
  return json;
}

function fail(res, what, err) {
  if (err?.status === 401) return res.status(401).json(BAD_KEY);
  const timedOut = err?.name === "TimeoutError" || err?.name === "AbortError";
  console.error(`AI ${what} failed:`, timedOut ? "timeout" : (err?.status ?? ""), redact(err?.message).slice(0, 300));
  res.status(timedOut ? 504 : 502).json({ error: timedOut ? "That took too long. Try again." : `Buddy could not ${what} right now. Try again.` });
}

/** Run a Responses call with a strict JSON schema and return the parsed object. */
export async function structured({ model, instructions, content, name, schema, timeoutMs = TEXT_TIMEOUT_MS, key }) {
  const json = await openai(
    "responses",
    {
      model,
      store: false,
      reasoning: { effort: "low" },
      input: [
        { role: "developer", content: instructions },
        { role: "user", content },
      ],
      text: { format: { type: "json_schema", name, strict: true, schema } },
    },
    timeoutMs,
    key,
  );
  const text =
    json.output_text ??
    (json.output ?? [])
      .flatMap((o) => o.content ?? [])
      .filter((c) => c.type === "output_text")
      .map((c) => c.text)
      .join("");
  return JSON.parse(text);
}

const obj = (properties) => ({ type: "object", properties, required: Object.keys(properties), additionalProperties: false });
const num = { type: "number" };
const str = { type: "string" };

// ---------------------------------------------------------------- meal snap
export const MEAL_SCHEMA = obj({
  items: { type: "array", items: obj({ name: str, portion: str, kcal: num, protein_g: num }) },
  total_kcal: num,
  protein_g: num,
  verdict: str,
  kind: { type: "string", enum: ["meal", "snack", "drink"] },
  healthy_score: { type: "integer", enum: [1, 2, 3, 4, 5] },
});

const MEAL_RULES = [
  "Look at the photo of food or drink and estimate nutrition.",
  "Kerala and Indian food is common: porotta, appam, puttu, idli, dosa, fish curry, beef fry, sadya, banana fry (pazham pori), chai, biriyani.",
  "List each visible item with a realistic portion and kcal and protein in grams. total_kcal and protein_g are the sums.",
  "kind: meal for plates, snack for fried or sweet bites, drink for chai/juice/coffee.",
  "healthy_score 1 (heavy) to 5 (great). verdict: at most 20 words, in the buddy voice, may suggest a small activity, never shaming.",
  "If the photo shows no food, return an empty items list, zeros, kind snack, healthy_score 3 and a verdict asking for a food photo.",
].join("\n");

export function cleanMeal(m) {
  const items = (m.items ?? []).slice(0, 12).map((i) => ({
    name: String(i.name).slice(0, 60),
    portion: String(i.portion).slice(0, 40),
    kcal: Math.max(0, Math.round(i.kcal)),
    protein_g: Math.max(0, Math.round(i.protein_g)),
  }));
  const words = String(m.verdict).trim().split(/\s+/);
  return {
    items,
    total_kcal: items.length ? items.reduce((s, i) => s + i.kcal, 0) : Math.max(0, Math.round(m.total_kcal)),
    protein_g: items.length ? items.reduce((s, i) => s + i.protein_g, 0) : Math.max(0, Math.round(m.protein_g)),
    verdict: words.slice(0, 24).join(" "),
    kind: m.kind,
    healthy_score: m.healthy_score,
  };
}

router.post("/meal", guard, async (req, res) => {
  const image = req.body?.image;
  if (typeof image !== "string" || !/^data:image\/(jpeg|png|webp);base64,/.test(image) || image.length > MAX_IMAGE_CHARS) {
    res.status(400).json({ error: "Send a JPEG, PNG or WebP photo as a data URL (under 4 MB)." });
    return;
  }
  try {
    const out = await structured({
      model: VISION_MODEL(),
      instructions: `${personaLine(normalizeTone(req.body?.tone))}\n${MEAL_RULES}`,
      content: [
        { type: "input_text", text: "What am I eating?" },
        { type: "input_image", image_url: image, detail: "low" },
      ],
      name: "meal_estimate",
      schema: MEAL_SCHEMA,
      key: req.openaiKey,
    });
    res.json(cleanMeal(out));
  } catch (err) {
    fail(res, "look at that meal", err);
  }
});

// ---------------------------------------------------------------- verdict
export const VERDICT_SCHEMA = obj({ headline: str, roast: str, tomorrow_task: str });

const VERDICT_RULES = [
  "Write today's verdict from the stats given.",
  "The numeric score is already computed: do not change or restate it as a different number.",
  "headline: at most 6 words. roast: at most 25 words, honest, in the buddy voice, mention one concrete stat or a broken promise, never body-shaming or guilt about weight.",
  "tomorrow_task: one concrete, small, safe task for tomorrow, at most 14 words.",
].join("\n");

const clip = (s, n) => String(s ?? "").trim().split(/\s+/).slice(0, n).join(" ");

router.post("/verdict", guard, async (req, res) => {
  const { score, stats } = req.body ?? {};
  if (!Number.isFinite(score) || score < 0 || score > 100 || typeof stats !== "object" || stats === null || JSON.stringify(stats).length > 6000) {
    res.status(400).json({ error: "A score (0-100) and day stats are required." });
    return;
  }
  try {
    const out = await structured({
      model: TEXT_MODEL(),
      instructions: `${personaLine(normalizeTone(req.body?.tone))}\n${VERDICT_RULES}`,
      content: [{ type: "input_text", text: JSON.stringify({ score: Math.round(score), stats }) }],
      name: "daily_verdict",
      schema: VERDICT_SCHEMA,
      key: req.openaiKey,
    });
    res.json({
      score: Math.round(score),
      headline: clip(out.headline, 7),
      roast: clip(out.roast, 28),
      tomorrow_task: clip(out.tomorrow_task, 18),
    });
  } catch (err) {
    fail(res, "write your verdict", err);
  }
});

// ---------------------------------------------------------------- proof card
router.post("/card", guard, async (req, res) => {
  const streak = Math.max(0, Math.min(9999, Math.floor(Number(req.body?.streak))));
  const score = Math.max(0, Math.min(100, Math.round(Number(req.body?.score))));
  if (!Number.isFinite(streak) || !Number.isFinite(score)) {
    res.status(400).json({ error: "streak and score are required numbers." });
    return;
  }
  const prompt = [
    "Square fun fitness poster, flat chunky sticker illustration, teal and marigold palette, white background with confetti.",
    "Center: FitBuddy, a cute teal round-headed mascot with a big smile, tiny arms flexing, celebrating.",
    `Big bold headline text exactly: "Day ${streak} streak". Below it, bold text exactly: "Score ${score}". No other text.`,
  ].join(" ");
  try {
    const json = await openai("images/generations", { model: IMAGE_MODEL(), prompt, size: "1024x1024", quality: "low", n: 1 }, IMAGE_TIMEOUT_MS, req.openaiKey);
    const b64 = json.data?.[0]?.b64_json;
    if (!b64) throw new Error("no image returned");
    res.json({ image: `data:image/png;base64,${b64}` });
  } catch (err) {
    fail(res, "draw your card", err);
  }
});

// ---------------------------------------------------------------- future you
export const FUTURE_SCENES = {
  marine: "jogging along the Marine Drive promenade in Kochi at golden sunset, the backwater and Chinese fishing nets behind, relaxed happy stride",
  turf: "playing a friendly evening turf football game under floodlights in Kerala, mid-stride with a smile, teammates blurred in the background",
  stairs: "climbing the office stairs in smart casual clothes with a gym bag, bright modern Kochi office building, confident easy smile",
  yoga: "doing a calm yoga pose on a rooftop at sunrise with coconut palms and a soft golden sky behind, peaceful happy face",
};

export function futurePrompt(scene) {
  return [
    "Edit this selfie into a realistic, natural photograph of the SAME person about 90 days later, after sticking to a daily fitness streak.",
    "Keep the identity exactly: same face shape, skin tone, hair, facial features, age and gender. It must clearly be the same person.",
    "They look a little fitter, healthier and happier: better posture, glowing skin, a genuine smile, slightly leaner and more energetic. Subtle and believable, no exaggerated muscles, no dramatic body change, no bodybuilder look.",
    `Scene: ${FUTURE_SCENES[scene]}. Wearing comfortable modest sportswear. Warm natural light, candid photo style.`,
    "Respectful and flattering, never mocking. No text, no logos, no watermark.",
  ].join(" ");
}

router.post("/future", guard, async (req, res) => {
  const image = req.body?.image;
  const scene = req.body?.scene ?? "marine";
  if (typeof image !== "string" || !/^data:image\/(jpeg|png|webp);base64,/.test(image) || image.length > MAX_IMAGE_CHARS) {
    res.status(400).json({ error: "Send your selfie as a JPEG, PNG or WebP data URL (under 4 MB)." });
    return;
  }
  if (!Object.hasOwn(FUTURE_SCENES, scene)) {
    res.status(400).json({ error: "Unknown scene." });
    return;
  }
  try {
    const [, mime, b64] = image.match(/^data:(image\/[a-z]+);base64,(.*)$/s);
    const form = new FormData();
    form.append("model", IMAGE_MODEL());
    form.append("prompt", futurePrompt(scene));
    form.append("size", "1024x1024");
    form.append("quality", "medium");
    form.append("image[]", new Blob([Buffer.from(b64, "base64")], { type: mime }), `selfie.${mime.split("/")[1]}`);
    const r = await fetch("https://api.openai.com/v1/images/edits", {
      method: "POST",
      headers: { Authorization: `Bearer ${req.openaiKey}` },
      body: form,
      signal: AbortSignal.timeout(FUTURE_TIMEOUT_MS),
    });
    const json = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(json?.error?.message ?? `OpenAI ${r.status}`), { status: r.status });
    const out = json.data?.[0]?.b64_json;
    if (!out) throw new Error("no image returned");
    res.json({ image: `data:image/png;base64,${out}`, scene });
  } catch (err) {
    fail(res, "picture future you", err);
  }
});

// ---------------------------------------------------------------- games coach
// The Responses API takes text, images and files but not video, so the browser sends
// evenly spaced JPEG frames plus a joint-angle summary per frame (no raw video leaves the phone).
const COACH_TIMEOUT_MS = 90_000;
export const COACH_MAX_FRAMES = 18;
const COACH_MAX_FRAME_CHARS = 600_000;
const COACH_MAX_TOTAL_CHARS = 7_000_000; // stays under the 8 MB JSON limit of /api/ai
const COACH_MODEL = () => process.env.OPENAI_COACH_MODEL ?? "gpt-6.2-sol";

export const COACH_SCHEMA = obj({
  game: str,
  level_guess: { type: "string", enum: ["beginner", "intermediate", "advanced"] },
  summary: str,
  strengths: { type: "array", items: obj({ title: str, detail: str }) },
  fixes: { type: "array", items: obj({ title: str, what_we_saw: str, how_to_fix: str, timestamp_s: num, frame_index: { type: "integer" } }) },
  drill: obj({ name: str, steps: { type: "array", items: str }, reps_or_time: str }),
  safety_note: str,
  progress_note: str,
});

const COACH_RULES = [
  "You are also a specific sports coach. The player sent frames from a short video of themselves playing, each with a timestamp and joint angles measured on the phone (0 = unknown).",
  "Ground every fix in what is visible in a frame or in the angle data, set frame_index to it. In the text never say 'frame N'; refer to the moment by time ('at 0:12') or by what is happening ('as you swing'). Never invent things you cannot see.",
  "Return exactly 3 fixes ordered by impact, at most 3 strengths, and one drill of at most 4 short steps. frame_index is the 0-based index of the frame that best shows the fix; timestamp_s is that frame's time.",
  "summary: at most 25 words, in the buddy voice, never shaming. Plain words, no jargon.",
  "level_guess is your honest estimate from the footage. safety_note: one short sentence if there is an injury risk (warm-up, landing, overextension), otherwise an empty string.",
  "If the video does not show the game clearly (no person, wrong sport, too dark or far), still fill the schema: say so in summary and in the fixes, with how_to_fix telling them exactly what to film instead (angle, distance, light). Use frame_index 0.",
  "Safety: no medical diagnosis. Pain or injury means see a physio.",
  "If a previous session is given, progress_note (at most 30 words, kind) says whether the old fixes improved, judged from the new frames and the measured numbers; name the fix that still needs work. If no previous session is given, progress_note is an empty string.",
].join("\n");

export function cleanCoach(c, frameCount, times = []) {
  const clip = (s, n) => String(s ?? "").trim().slice(0, n);
  const words = clip(c.summary, 400).split(/\s+/).filter(Boolean);
  const fixes = (c.fixes ?? []).slice(0, 3).map((f) => {
    const frame_index = Math.min(Math.max(0, Math.round(Number(f.frame_index) || 0)), Math.max(0, frameCount - 1));
    const t = Number(f.timestamp_s);
    return {
      title: clip(f.title, 80),
      what_we_saw: clip(f.what_we_saw, 300),
      how_to_fix: clip(f.how_to_fix, 400),
      timestamp_s: Number.isFinite(t) ? Math.max(0, Math.round(t * 10) / 10) : (times[frame_index] ?? 0),
      frame_index,
    };
  });
  return {
    game: clip(c.game, 60),
    level_guess: c.level_guess,
    summary: words.slice(0, 25).join(" "),
    strengths: (c.strengths ?? []).slice(0, 3).map((s) => ({ title: clip(s.title, 80), detail: clip(s.detail, 240) })),
    fixes,
    drill: {
      name: clip(c.drill?.name, 80),
      steps: (c.drill?.steps ?? []).slice(0, 4).map((s) => clip(s, 200)),
      reps_or_time: clip(c.drill?.reps_or_time, 60),
    },
    safety_note: clip(c.safety_note, 240),
    progress_note: clip(c.progress_note, 300),
  };
}

/** Returns an error message or null. */
export function checkCoachBody(b) {
  if (typeof b?.game !== "string" || !b.game.trim() || b.game.length > 60) return "Tell us which game this is.";
  if (b.goal != null && (typeof b.goal !== "string" || b.goal.length > 200)) return "Keep the goal short.";
  const frames = b.frames;
  if (!Array.isArray(frames) || frames.length < 3 || frames.length > COACH_MAX_FRAMES) return "Send between 3 and 18 frames.";
  let total = 0;
  for (const f of frames) {
    if (typeof f?.image !== "string" || !/^data:image\/jpeg;base64,/.test(f.image) || f.image.length > COACH_MAX_FRAME_CHARS) return "Frames must be JPEG data URLs under 450 KB.";
    if (!Number.isFinite(f.t) || f.t < 0 || f.t > 120) return "Bad frame timestamp.";
    if (f.summary != null && (typeof f.summary !== "string" || f.summary.length > 600)) return "Bad frame summary.";
    total += f.image.length;
  }
  if (total > COACH_MAX_TOTAL_CHARS) return "Those frames are too big. Try a shorter clip.";
  return b.previous == null ? null : checkPrevious(b.previous);
}

/** Optional summary of the last session of the same game. Small on purpose. */
export function checkPrevious(p) {
  const bad = "Bad previous session.";
  if (typeof p !== "object" || Array.isArray(p) || typeof p.summary !== "string" || p.summary.length > 400) return bad;
  if (!Array.isArray(p.fixes) || p.fixes.length > 3) return bad;
  for (const f of p.fixes) if (typeof f?.title !== "string" || f.title.length > 100 || typeof f.how_to_fix !== "string" || f.how_to_fix.length > 400) return bad;
  if (p.metrics != null && (typeof p.metrics !== "object" || Object.keys(p.metrics).length > 8 || Object.values(p.metrics).some((v) => v !== null && !Number.isFinite(v)))) return bad;
  return null;
}

router.post("/coach", guard, async (req, res) => {
  const bad = checkCoachBody(req.body);
  if (bad) {
    res.status(400).json({ error: bad });
    return;
  }
  const { game, goal, frames, previous } = req.body;
  try {
    const content = [
      { type: "input_text", text: `Game: ${game.trim()}\nPlayer wants to improve: ${goal?.trim() || "anything that helps most"}\n${frames.length} frames follow, in time order.` },
    ];
    if (previous) content.push({ type: "input_text", text: `Previous session of this game (judge whether these fixes improved): ${JSON.stringify({ summary: previous.summary, fixes: previous.fixes, metrics_deg: previous.metrics ?? {} })}` });
    frames.forEach((f, i) => {
      content.push({ type: "input_text", text: `Frame ${i} at ${f.t.toFixed(1)}s. ${f.summary ?? "no pose data"}` });
      content.push({ type: "input_image", image_url: f.image, detail: "auto" });
    });
    const out = await structured({ model: COACH_MODEL(), instructions: `${personaLine(normalizeTone(req.body?.tone))}\n${COACH_RULES}`, content, name: "game_coach", schema: COACH_SCHEMA, timeoutMs: COACH_TIMEOUT_MS, key: req.openaiKey });
    res.json(cleanCoach(out, frames.length, frames.map((f) => f.t)));
  } catch (err) {
    fail(res, "coach your game", err);
  }
});

// ---------------------------------------------------------------- pro comparison ("show me good form")
// Edits the player's own frame so the same person shows the corrected form. Cached per (frame, fix).
const REFERENCE_CACHE_MAX = 10;
const REFERENCE_CACHE_MAX_CHARS = 2_000_000; // bigger results are not cached (isolate memory)
const referenceCache = new Map();

export function referencePrompt(howToFix) {
  return [
    "Edit this photo of an amateur athlete mid-game.",
    `Same person, same place, now with correct form: ${howToFix}`,
    "Keep the identity, clothes, camera angle, lighting and background exactly the same; only the body position changes. Realistic photo, no text, no logos, no watermark.",
  ].join(" ");
}

export function checkReferenceBody(b) {
  const image = b?.image;
  if (typeof image !== "string" || !/^data:image\/(jpeg|png|webp);base64,/.test(image) || image.length > MAX_IMAGE_CHARS) return "Send the frame as a JPEG, PNG or WebP data URL (under 4 MB).";
  const fix = b.how_to_fix;
  if (typeof fix !== "string" || fix.trim().length < 5 || fix.length > 400) return "Tell us how to fix it (5 to 400 characters).";
  return null;
}

router.post("/coach/reference", guard, async (req, res) => {
  const bad = checkReferenceBody(req.body);
  if (bad) {
    res.status(400).json({ error: bad });
    return;
  }
  const { image } = req.body;
  const howToFix = req.body.how_to_fix.trim();
  // Per user and over the whole frame, so one user can never get another user's picture back.
  const key = crypto.createHash("sha256").update(`${req.userId ?? ""}|${image}|${howToFix}`).digest("hex");
  if (referenceCache.has(key)) {
    res.json({ image: referenceCache.get(key), cached: true });
    return;
  }
  try {
    const [, mime, b64] = image.match(/^data:(image\/[a-z]+);base64,(.*)$/s);
    const form = new FormData();
    form.append("model", IMAGE_MODEL());
    form.append("prompt", referencePrompt(howToFix));
    form.append("size", "1024x1024");
    form.append("quality", "low");
    form.append("image[]", new Blob([Buffer.from(b64, "base64")], { type: mime }), `frame.${mime.split("/")[1]}`);
    const r = await fetch("https://api.openai.com/v1/images/edits", {
      method: "POST",
      headers: { Authorization: `Bearer ${req.openaiKey}` },
      body: form,
      signal: AbortSignal.timeout(FUTURE_TIMEOUT_MS),
    });
    const json = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(json?.error?.message ?? `OpenAI ${r.status}`), { status: r.status });
    const out = json.data?.[0]?.b64_json;
    if (!out) throw new Error("no image returned");
    const dataUrl = `data:image/png;base64,${out}`;
    if (dataUrl.length <= REFERENCE_CACHE_MAX_CHARS) {
      while (referenceCache.size >= REFERENCE_CACHE_MAX) referenceCache.delete(referenceCache.keys().next().value);
      referenceCache.set(key, dataUrl);
    }
    res.json({ image: dataUrl });
  } catch (err) {
    fail(res, "show good form", err);
  }
});
