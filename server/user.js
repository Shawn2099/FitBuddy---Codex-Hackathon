// Per-browser identity without accounts: a random 128-bit id in the HttpOnly cookie `fb_uid`.
// Everything the server keeps for one person (sync snapshot, partner link, ChatGPT token, Google Health) lives under
// data/users/<uid>/. Public links (partner page, ChatGPT connector) find their owner through data/idx/<kind>/<token>.
import crypto from "node:crypto";
import path from "node:path";
import { readText, removeText, writeText } from "./store.js";
import { onWorkers } from "./runtime.js";

export const UID_COOKIE = "fb_uid";
const UID_RE = /^[0-9a-f]{32}$/;
const TOKEN_RE = /^[\w-]{8,128}$/;

export const dataRoot = () => path.resolve(process.env.FITBUDDY_DATA_DIR ?? "data");
export const validUid = (v) => typeof v === "string" && UID_RE.test(v);
export const newUid = () => crypto.randomBytes(16).toString("hex");

/** Path of one user's file (store key users/<uid>/<name>). */
export function userFile(uid, name) {
  if (!validUid(uid)) throw new Error("bad user id");
  return path.join(dataRoot(), "users", uid, name);
}

const idxFile = (kind, token) => path.join(dataRoot(), "idx", kind, token);

/** Owner of a public token (partner link or ChatGPT connector), or null. */
export function userForToken(kind, token) {
  if (typeof token !== "string" || !TOKEN_RE.test(token)) return null;
  const uid = (readText(idxFile(kind, token)) ?? "").trim();
  return validUid(uid) ? uid : null;
}
export const setTokenOwner = (kind, token, uid) => writeText(idxFile(kind, token), uid);
export const dropToken = (kind, token) => typeof token === "string" && TOKEN_RE.test(token) && removeText(idxFile(kind, token));

export function uidFromCookie(header) {
  const m = String(header || "").match(new RegExp(`(?:^|;\\s*)${UID_COOKIE}=([0-9a-f]{32})(?:;|$)`));
  return m ? m[1] : null;
}

function appendCookie(res, cookie) {
  const prev = res.getHeader("Set-Cookie");
  res.setHeader("Set-Cookie", prev ? [...(Array.isArray(prev) ? prev : [prev]), cookie] : cookie);
}

const LEGACY = ["fitbuddy.json", "partners.json", "mcp-token.txt", "google-health.json"];
const isLoopback = (ip = "") => ip === "::1" || ip.startsWith("127.") || ip.startsWith("::ffff:127.");

/**
 * Laptop upgrade from single-user data/*.json: the first browser on this laptop (loopback, no cookie yet) takes over
 * the old files once, so the owner keeps their sync snapshot, partner link and ChatGPT connector URL.
 */
export function claimLegacy(uid, root = dataRoot()) {
  const marker = path.join(root, "users", ".legacy-claimed");
  if (readText(marker) !== null) return false;
  const files = LEGACY.map((name) => [name, readText(path.join(root, name))]).filter(([, text]) => text !== null);
  if (!files.length) return false;
  for (const [name, text] of files) writeText(userFile(uid, name), text);
  try {
    const partner = JSON.parse(files.find(([n]) => n === "partners.json")?.[1] ?? "null")?.invite?.token;
    if (partner) setTokenOwner("partner", partner, uid);
  } catch {
    /* unreadable partners.json: no partner link to keep */
  }
  const mcp = (files.find(([n]) => n === "mcp-token.txt")?.[1] ?? "").trim();
  if (mcp.length >= 16) setTokenOwner("mcp", mcp, uid);
  writeText(marker, uid);
  return true;
}

/** Express middleware: req.userId from the cookie, or a new id (and cookie) for a first visit. */
export function userId(req, res, next) {
  let uid = uidFromCookie(req.headers.cookie);
  if (!uid) {
    uid = newUid();
    // Browsers only (they send Sec-Fetch-Mode); start.sh's curl health checks must not claim the old data.
    const browser = Boolean(req.headers["sec-fetch-mode"]);
    if (!onWorkers && browser && !req.headers["cf-connecting-ip"] && isLoopback(req.socket?.remoteAddress)) claimLegacy(uid);
    const https = onWorkers || req.secure || String(req.headers["x-forwarded-proto"] ?? "").startsWith("https");
    appendCookie(res, `${UID_COOKIE}=${uid}; HttpOnly; SameSite=Lax; Max-Age=31536000; Path=/${https ? "; Secure" : ""}`);
  }
  req.userId = uid;
  next();
}
