// Excuse memory: turns a call transcript into excuses + mood + a one-line summary (Responses API, JSON schema).
import express from "express";
import { BAD_KEY, NO_KEY, openaiKey, redact } from "./openai-key.js";

const MODEL = () => process.env.OPENAI_MEMORY_MODEL ?? process.env.OPENAI_TEXT_MODEL ?? "gpt-6.2-sol";
export const CATEGORIES = ["tired", "busy", "weather", "pain", "lazy", "other"];

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["excuses", "mood", "one_line_summary"],
  properties: {
    excuses: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["text", "category"],
        properties: { text: { type: "string" }, category: { type: "string", enum: CATEGORIES } },
      },
    },
    mood: { type: "string", enum: ["upbeat", "neutral", "low", "stressed"] },
    one_line_summary: { type: "string" },
  },
};

const router = express.Router();

router.post("/summarize", async (req, res) => {
  const transcript = String(req.body?.transcript ?? "").slice(0, 8000);
  if (!transcript.trim()) return res.json({ excuses: [], mood: "neutral", one_line_summary: "" });
  const key = openaiKey(req);
  if (!key) return res.status(401).json(NO_KEY);
  try {
    const r = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(20000),
      body: JSON.stringify({
        model: MODEL(),
        instructions:
          "You read a short check-in call between a fitness buddy and a user. List the excuses the USER gave for skipping exercise (short quote or paraphrase, max 8 words each; none if they gave none), classify each, judge their mood, and write one kind sentence (max 20 words) summarising the call. Never invent excuses.",
        input: transcript,
        text: { format: { type: "json_schema", name: "call_memory", strict: true, schema: SCHEMA } },
      }),
    });
    if (r.status === 401) return res.status(401).json(BAD_KEY);
    const body = await r.json();
    if (!r.ok) throw new Error(body?.error?.message ?? r.status);
    const text = body.output?.flatMap((o) => o.content ?? []).find((c) => c.type === "output_text")?.text;
    res.json(JSON.parse(text));
  } catch (err) {
    console.error("memory summarize failed", redact(err.message));
    res.status(502).json({ error: "Summary failed" });
  }
});

export default router;
