import { describe, expect, it } from "vitest";
import crypto from "node:crypto";
import { encryptPayload, fromB64url, generateVAPIDKeys, sendNotification, setVapidDetails, vapidHeader } from "../server/webpush.js";

// A browser-side subscription made with Node crypto, so the test can decrypt like a real push receiver.
function receiver() {
  const ecdh = crypto.createECDH("prime256v1");
  ecdh.generateKeys();
  const auth = crypto.randomBytes(16);
  return { ecdh, auth, subscription: { endpoint: "https://push.example.com/send/abc", keys: { p256dh: ecdh.getPublicKey().toString("base64url"), auth: auth.toString("base64url") } } };
}

const hkdf = (salt, ikm, info, len) => Buffer.from(crypto.hkdfSync("sha256", ikm, salt, info, len));

function decrypt(body, { ecdh, auth }) {
  const salt = body.subarray(0, 16);
  const idlen = body[20];
  const asPublic = body.subarray(21, 21 + idlen);
  const cipher = body.subarray(21 + idlen);
  const shared = ecdh.computeSecret(asPublic);
  const ikm = hkdf(auth, shared, Buffer.concat([Buffer.from("WebPush: info\0"), ecdh.getPublicKey(), asPublic]), 32);
  const cek = hkdf(salt, ikm, Buffer.from("Content-Encoding: aes128gcm\0"), 16);
  const nonce = hkdf(salt, ikm, Buffer.from("Content-Encoding: nonce\0"), 12);
  const d = crypto.createDecipheriv("aes-128-gcm", cek, nonce);
  d.setAuthTag(cipher.subarray(cipher.length - 16));
  const plain = Buffer.concat([d.update(cipher.subarray(0, cipher.length - 16)), d.final()]);
  expect(plain[plain.length - 1]).toBe(2); // last-record delimiter
  return plain.subarray(0, -1).toString("utf8");
}

describe("webpush (WebCrypto)", () => {
  it("encrypts a payload the browser can decrypt (RFC 8291)", async () => {
    const r = receiver();
    const body = Buffer.from(await encryptPayload(r.subscription, JSON.stringify({ type: "buddy-heartbeat" })));
    expect(body.readUInt32BE(16)).toBe(4096);
    expect(decrypt(body, r)).toBe('{"type":"buddy-heartbeat"}');
  });

  it("makes VAPID keys in web-push's format and signs a JWT a push service can verify", async () => {
    const keys = await generateVAPIDKeys();
    expect(fromB64url(keys.publicKey)).toHaveLength(65);
    expect(fromB64url(keys.privateKey)).toHaveLength(32);
    setVapidDetails("mailto:test@example.invalid", keys.publicKey, keys.privateKey);
    const header = await vapidHeader("https://fcm.googleapis.com/fcm/send/xyz", Date.parse("2026-12-11T00:00:00Z"));
    const [, jwt, k] = /^vapid t=([^,]+), k=(.+)$/.exec(header);
    expect(k).toBe(keys.publicKey);
    const [h, p, s] = jwt.split(".");
    expect(JSON.parse(Buffer.from(p, "base64url"))).toMatchObject({ aud: "https://fcm.googleapis.com", sub: "mailto:test@example.invalid" });
    const pub = crypto.createPublicKey({ key: { kty: "EC", crv: "P-256", x: Buffer.from(fromB64url(k).slice(1, 33)).toString("base64url"), y: Buffer.from(fromB64url(k).slice(33)).toString("base64url") }, format: "jwk" });
    const ok = crypto.verify("sha256", Buffer.from(`${h}.${p}`), { key: pub, dsaEncoding: "ieee-p1363" }, Buffer.from(s, "base64url"));
    expect(ok).toBe(true);
  });

  it("accepts keys made by Node's ECDH (old data/vapid.json from the web-push package)", async () => {
    const ecdh = crypto.createECDH("prime256v1");
    ecdh.generateKeys();
    setVapidDetails("mailto:a@b.invalid", ecdh.getPublicKey().toString("base64url"), ecdh.getPrivateKey().toString("base64url"));
    await expect(vapidHeader("https://web.push.apple.com/x")).resolves.toMatch(/^vapid t=/);
  });

  it("posts with push headers and reports errors like web-push", async () => {
    const keys = await generateVAPIDKeys();
    setVapidDetails("mailto:a@b.invalid", keys.publicKey, keys.privateKey);
    const r = receiver();
    let seen;
    const ok = await sendNotification(r.subscription, "hi", { TTL: 30, urgency: "high", topic: "beat", fetchImpl: async (url, init) => ((seen = init), new Response(null, { status: 201 })) });
    expect(ok.statusCode).toBe(201);
    expect(seen.headers).toMatchObject({ TTL: "30", Urgency: "high", Topic: "beat", "Content-Encoding": "aes128gcm" });
    expect(decrypt(Buffer.from(seen.body), r)).toBe("hi");
    const gone = sendNotification(r.subscription, "hi", { fetchImpl: async () => new Response("gone", { status: 410, headers: { "Retry-After": "5" } }) });
    await expect(gone).rejects.toMatchObject({ statusCode: 410, headers: { "retry-after": "5" } });
  });
});
