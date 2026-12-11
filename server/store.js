// Small durable text store for the server's JSON files (sync snapshot, push subscriptions, keys, caches).
// Node: plain files under data/ with atomic writes.
// Cloudflare Worker: one D1 table `kv(k, v)`. Each request first loads the table into memory (hydrate),
// the code reads and writes synchronously as before, and changed keys are written back afterwards (flush).
// Keys are paths relative to the data root (users/<uid>/fitbuddy.json, idx/partner/<token>, push.json);
// files outside it (tests' temp dirs) fall back to the file name.
import fs from "node:fs";
import path from "node:path";
import { onWorkers } from "./runtime.js";

const mem = new Map();
const dirty = new Set();
let memory = onWorkers;
const root = () => path.resolve(process.env.FITBUDDY_DATA_DIR ?? "data");
export function storeKey(file) {
  const rel = path.relative(root(), path.resolve(String(file)));
  if (!rel || rel.startsWith("..") || path.isAbsolute(rel)) return path.basename(String(file));
  return rel.split(path.sep).join("/");
}
const key = storeKey;

/** Tests: switch to the in-memory (Worker) mode. */
export function useMemoryStore(on = true) {
  memory = on;
  mem.clear();
  dirty.clear();
}

export function readText(file) {
  if (memory) return mem.get(key(file)) ?? null;
  try {
    return fs.readFileSync(file, "utf8");
  } catch {
    return null;
  }
}

export function writeText(file, text, { mode } = {}) {
  if (memory) {
    mem.set(key(file), String(text));
    dirty.add(key(file));
    return;
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, text, mode ? { mode } : undefined);
  fs.renameSync(tmp, file);
}

export function removeText(file) {
  if (memory) {
    mem.delete(key(file));
    dirty.add(key(file));
    return;
  }
  fs.rmSync(file, { force: true });
}

export function readJson(file, fallback = null) {
  const text = readText(file);
  if (text === null) return fallback;
  try {
    return JSON.parse(text);
  } catch {
    return fallback;
  }
}

export const writeJson = (file, value, opts) => writeText(file, JSON.stringify(value), opts);

const active = new Map(); // uid -> requests in flight in this isolate (their rows must not be evicted)
const ownerOf = (k) => (k.startsWith("users/") ? k.split("/")[1] : null);

/**
 * Load shared rows, index rows and one user's rows (users/<uid>/...) from D1 into memory; uid null = shared only.
 * Rows of users with no request in flight are dropped from memory, so an isolate never serves or piles up someone
 * else's data. Keys changed in this isolate but not yet flushed are kept. Pair every successful hydrate(db, uid) with release(uid); a hydrate that throws releases itself.
 */
export async function hydrate(db, uid = null) {
  if (uid) active.set(uid, (active.get(uid) ?? 0) + 1);
  const own = uid ? `users/${uid}/%` : "users/-/%"; // "-" is never a user id
  let results;
  try {
    ({ results = [] } = await db.prepare("SELECT k, v FROM kv WHERE k NOT LIKE 'users/%' OR k LIKE ?1").bind(own).all());
  } catch (err) {
    release(uid); // the caller never got a hydrated store, so it must not release again
    throw err;
  }
  const seen = new Set();
  for (const row of results) {
    seen.add(row.k);
    if (!dirty.has(row.k)) mem.set(row.k, row.v);
  }
  for (const k of [...mem.keys()]) {
    if (seen.has(k) || dirty.has(k)) continue;
    const owner = ownerOf(k);
    if (owner && owner !== uid && active.has(owner)) continue; // another request is using it right now
    mem.delete(k);
  }
}

export function release(uid) {
  if (!uid) return;
  const n = (active.get(uid) ?? 1) - 1;
  if (n > 0) active.set(uid, n);
  else active.delete(uid);
}

/** One row straight from D1 (used to find a token's owner before hydrating). */
export async function readRow(db, k) {
  const row = await db.prepare("SELECT v FROM kv WHERE k = ?1").bind(k).first();
  return row?.v ?? null;
}

/** Write changed keys back to D1 in one batch. */
export async function flush(db) {
  if (!dirty.size) return;
  const keys = [...dirty];
  dirty.clear();
  const stmts = keys.map((k) =>
    mem.has(k)
      ? db.prepare("INSERT INTO kv (k, v) VALUES (?1, ?2) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(k, mem.get(k))
      : db.prepare("DELETE FROM kv WHERE k = ?1").bind(k),
  );
  try {
    await db.batch(stmts);
  } catch (err) {
    for (const k of keys) dirty.add(k); // retry with the next flush
    throw err;
  }
}
