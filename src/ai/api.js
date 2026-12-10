// Browser side of /api/ai. The server owns the OpenAI key; we only post photos and day stats.
export async function postAi(path, body, timeoutMs = 45000) {
  // Loaded lazily so pure modules that import this file stay usable outside the browser.
  const store = await import("../store.js");
  let res;
  try {
    res = await fetch(`/api/ai/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, tone: store.get().settings?.tone ?? "chill" }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    const timeout = err?.name === "TimeoutError";
    throw new Error(timeout ? "That took too long. Try again." : "Can't reach Buddy's brain. Check your connection.", { cause: err });
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? "Something went wrong. Try again.");
  return json;
}
