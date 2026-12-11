// Where the server runs: Node on the laptop, or a Cloudflare Worker (worker/index.js).
export const onWorkers = typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";

let runner = (promise) => promise.catch((err) => console.warn("[background]", err?.message ?? err));

/** Keep work going after the response is sent (Workers: ctx.waitUntil; Node: just let it run). */
export function background(promise) {
  runner(Promise.resolve(promise));
}

export function setBackgroundRunner(fn) {
  runner = fn;
}

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
