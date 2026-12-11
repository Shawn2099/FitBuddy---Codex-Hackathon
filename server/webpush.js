// Web Push with WebCrypto only, so it runs in Node and in Cloudflare Workers (the `web-push` package needs Node's https).
// Payload encryption: RFC 8291 (aes128gcm, RFC 8188). Server identity: VAPID, RFC 8292 (ES256 JWT).
// Key format matches `web-push`: base64url raw P-256 public point (65 bytes) and private scalar (32 bytes).

const subtle = () => globalThis.crypto.subtle;
const enc = new TextEncoder();

export const b64url = (bytes) => {
  let s = "";
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
export const fromB64url = (str) => {
  const s = atob(String(str).replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(String(str).length / 4) * 4, "="));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
};
const concat = (...parts) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
};

export async function generateVAPIDKeys() {
  const pair = await subtle().generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const pub = new Uint8Array(await subtle().exportKey("raw", pair.publicKey));
  const jwk = await subtle().exportKey("jwk", pair.privateKey);
  return { publicKey: b64url(pub), privateKey: jwk.d };
}

let vapid = null;
export function setVapidDetails(subject, publicKey, privateKey) {
  vapid = { subject, publicKey, privateKey, key: null };
}

async function signingKey() {
  if (vapid.key) return vapid.key;
  const pub = fromB64url(vapid.publicKey);
  vapid.key = await subtle().importKey(
    "jwk",
    { kty: "EC", crv: "P-256", x: b64url(pub.slice(1, 33)), y: b64url(pub.slice(33, 65)), d: vapid.privateKey, ext: true },
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"],
  );
  return vapid.key;
}

/** VAPID Authorization header for one push service origin. */
export async function vapidHeader(endpoint, now = Date.now()) {
  if (!vapid) throw new Error("setVapidDetails first");
  const aud = new URL(endpoint).origin;
  const head = b64url(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const body = b64url(enc.encode(JSON.stringify({ aud, exp: Math.floor(now / 1000) + 12 * 3600, sub: vapid.subject })));
  const sig = await subtle().sign({ name: "ECDSA", hash: "SHA-256" }, await signingKey(), enc.encode(`${head}.${body}`));
  return `vapid t=${head}.${body}.${b64url(sig)}, k=${vapid.publicKey}`;
}

async function hkdf(salt, ikm, info, bytes) {
  const key = await subtle().importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await subtle().deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, key, bytes * 8));
}

/** Encrypt one payload for a subscription (RFC 8291). Returns the full aes128gcm body. */
export async function encryptPayload(subscription, payload, { salt = crypto.getRandomValues(new Uint8Array(16)), serverKeys } = {}) {
  const uaPublic = fromB64url(subscription.keys.p256dh);
  const authSecret = fromB64url(subscription.keys.auth);
  const pair = serverKeys ?? (await subtle().generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]));
  const asPublic = new Uint8Array(await subtle().exportKey("raw", pair.publicKey));
  const uaKey = await subtle().importKey("raw", uaPublic, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = new Uint8Array(await subtle().deriveBits({ name: "ECDH", public: uaKey }, pair.privateKey, 256));
  const ikm = await hkdf(authSecret, shared, concat(enc.encode("WebPush: info\0"), uaPublic, asPublic), 32);
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  const key = await subtle().importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const plain = concat(typeof payload === "string" ? enc.encode(payload) : new Uint8Array(payload), new Uint8Array([2]));
  const cipher = new Uint8Array(await subtle().encrypt({ name: "AES-GCM", iv: nonce }, key, plain));
  const rs = new Uint8Array([0, 0, 16, 0]); // record size 4096
  return concat(salt, rs, new Uint8Array([asPublic.length]), asPublic, cipher);
}

/** Same contract as web-push's sendNotification: resolves {statusCode}, throws an error with statusCode/headers/body. */
export async function sendNotification(subscription, payload, { TTL = 60, urgency, topic, fetchImpl = fetch } = {}) {
  const headers = { TTL: String(TTL), Authorization: await vapidHeader(subscription.endpoint) };
  if (urgency) headers.Urgency = urgency;
  if (topic) headers.Topic = topic;
  let body;
  if (payload !== undefined && payload !== null && payload !== "") {
    body = await encryptPayload(subscription, payload);
    headers["Content-Encoding"] = "aes128gcm";
    headers["Content-Type"] = "application/octet-stream";
  }
  const r = await fetchImpl(subscription.endpoint, { method: "POST", headers, body, signal: AbortSignal.timeout(15_000) });
  if (r.status >= 200 && r.status < 300) return { statusCode: r.status };
  const err = new Error(`push service ${r.status}`);
  err.statusCode = r.status;
  err.headers = Object.fromEntries(r.headers);
  err.body = await r.text().catch(() => "");
  throw err;
}
