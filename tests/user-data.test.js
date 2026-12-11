import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Every module resolves the data root lazily from FITBUDDY_DATA_DIR, so point it at a temp dir first.
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fb-users-"));
process.env.FITBUDDY_DATA_DIR = dir;

const { storeKey, hydrate, release, flush, readText, writeText, useMemoryStore } = await import("../server/store.js");
const { userFile, userForToken, newUid, uidFromCookie, claimLegacy } = await import("../server/user.js");
const { syncStoreFor } = await import("../server/sync.js");
const { partnerStoreFor } = await import("../server/partner.js");
const { userMcpToken } = await import("../server/mcp.js");
const { createApp } = await import("../server/app.js");

const A = "a".repeat(32);
const B = "b".repeat(32);

describe("store keys", () => {
  it("are paths relative to the data root, else the file name", () => {
    expect(storeKey(userFile(A, "fitbuddy.json"))).toBe(`users/${A}/fitbuddy.json`);
    expect(storeKey(path.join(dir, "push.json"))).toBe("push.json");
    expect(storeKey(path.join(dir, "idx", "mcp", "tok"))).toBe("idx/mcp/tok");
    expect(storeKey("/somewhere/else/vapid.json")).toBe("vapid.json");
  });
});

describe("user ids", () => {
  it("are 32 hex chars read from the fb_uid cookie", () => {
    expect(newUid()).toMatch(/^[0-9a-f]{32}$/);
    expect(uidFromCookie(`x=1; fb_uid=${A}; y=2`)).toBe(A);
    expect(uidFromCookie("fb_uid=nothex")).toBeNull();
  });
});

describe("per-user data (files)", () => {
  it("keeps each user's sync snapshot apart", () => {
    syncStoreFor(A).setSnapshot({ name: "Asha", streak: 4 });
    syncStoreFor(B).setSnapshot({ name: "Bilal", streak: 1 });
    syncStoreFor(A).queueLog("water", 2);
    expect(syncStoreFor(A).view().name).toBe("Asha");
    expect(syncStoreFor(B).view().name).toBe("Bilal");
    expect(syncStoreFor(A).pending()).toHaveLength(1);
    expect(syncStoreFor(B).pending()).toHaveLength(0);
  });

  it("indexes a partner token to its owner and drops it on revoke", () => {
    const t = partnerStoreFor(A).create();
    expect(userForToken("partner", t)).toBe(A);
    expect(partnerStoreFor(B).isActive(t)).toBe(false);
    partnerStoreFor(A).revoke();
    expect(userForToken("partner", t)).toBeNull();
  });

  it("gives each user their own ChatGPT connector token", () => {
    const ta = userMcpToken(A);
    const tb = userMcpToken(B);
    expect(ta).not.toBe(tb);
    expect(userMcpToken(A)).toBe(ta);
    expect(userForToken("mcp", ta)).toBe(A);
    expect(userForToken("mcp", tb)).toBe(B);
    expect(userForToken("mcp", "../../etc/passwd")).toBeNull();
  });

  it("hands old single-user files to the first laptop browser, once", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "fb-legacy-"));
    fs.writeFileSync(path.join(root, "fitbuddy.json"), JSON.stringify({ snapshot: { name: "Owner" }, pending: [] }));
    fs.writeFileSync(path.join(root, "mcp-token.txt"), "legacy-token-1234567890\n");
    const old = process.env.FITBUDDY_DATA_DIR;
    process.env.FITBUDDY_DATA_DIR = root;
    try {
      const C = "c".repeat(32);
      expect(claimLegacy(C, root)).toBe(true);
      expect(JSON.parse(readText(userFile(C, "fitbuddy.json"))).snapshot.name).toBe("Owner");
      expect(userForToken("mcp", "legacy-token-1234567890")).toBe(C);
      expect(claimLegacy("d".repeat(32), root)).toBe(false);
    } finally {
      process.env.FITBUDDY_DATA_DIR = old;
    }
  });
});

describe("per-user HTTP routes", () => {
  let server, base;
  beforeAll(async () => {
    const app = createApp();
    await new Promise((r) => (server = app.listen(0, "127.0.0.1", r)));
    base = `http://127.0.0.1:${server.address().port}`;
  });
  afterAll(() => server.close());

  const as = (uid) => ({ cookie: `fb_uid=${uid}`, origin: base, "content-type": "application/json" });

  it("gives a first visit its own fb_uid cookie", async () => {
    const r = await fetch(`${base}/api/health`);
    expect(r.headers.get("set-cookie")).toMatch(/^fb_uid=[0-9a-f]{32}; HttpOnly; SameSite=Lax; Max-Age=31536000; Path=\//);
    const again = await fetch(`${base}/api/health`, { headers: { cookie: `fb_uid=${A}` } });
    expect(again.headers.get("set-cookie")).toBeNull();
  });

  it("serves each user's own data to partner links and ChatGPT", async () => {
    for (const [uid, name] of [[A, "Asha"], [B, "Bilal"]]) {
      const r = await fetch(`${base}/api/sync/snapshot`, { method: "POST", headers: as(uid), body: JSON.stringify({ snapshot: { name, streak: 2 } }) });
      expect(r.status).toBe(200);
    }
    const invite = async (uid) => (await (await fetch(`${base}/api/partner/invite`, { method: "POST", headers: as(uid) })).json()).url.split("/p/")[1];
    const [pa, pb] = [await invite(A), await invite(B)];
    // The friend's own cookie (another FitBuddy user) must not change whose status they see.
    const status = async (t) => (await (await fetch(`${base}/api/partner/${t}/status`, { headers: { cookie: `fb_uid=${B}` } })).json()).name;
    expect(await status(pa)).toBe("Asha");
    expect(await status(pb)).toBe("Bilal");

    const urlA = (await (await fetch(`${base}/api/mcp/url`, { headers: as(A) })).json()).url;
    const urlB = (await (await fetch(`${base}/api/mcp/url`, { headers: as(B) })).json()).url;
    expect(urlA).not.toBe(urlB);
    const today = async (url) => {
      const r = await fetch(url.replace(/^https?:\/\/[^/]+/, base), {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "get_today", arguments: {} } }),
      });
      return (await r.json()).result.structuredContent.name;
    };
    expect(await today(urlA)).toBe("Asha");
    expect(await today(urlB)).toBe("Bilal");
    const bare = await fetch(`${base}/mcp`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
    expect(bare.status).toBe(401);
  });
});

describe("D1 hydrate (Worker mode)", () => {
  // A tiny stand-in for D1: prepare/bind/all/first/batch over a Map, with the two queries the store uses.
  function fakeDb(rows) {
    const like = (k, pat) => new RegExp(`^${pat.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*")}$`).test(k);
    const stmt = (sql, args = []) => ({
      bind: (...a) => stmt(sql, a),
      all: async () => ({ results: [...rows].filter(([k]) => !k.startsWith("users/") || like(k, args[0])).map(([k, v]) => ({ k, v })) }),
      first: async () => (rows.has(args[0]) ? { v: rows.get(args[0]) } : null),
      run: async () => (sql.startsWith("INSERT") ? rows.set(args[0], args[1]) : rows.delete(args[0])),
    });
    return { rows, prepare: (sql) => stmt(sql), batch: async (list) => Promise.all(list.map((s) => s.run())) };
  }

  it("loads shared rows + one user's rows and never another user's", async () => {
    useMemoryStore(true);
    try {
      const db = fakeDb(new Map([["push.json", "[]"], ["idx/mcp/t1", A], [`users/${A}/fitbuddy.json`, "A"], [`users/${B}/fitbuddy.json`, "B"]]));
      await hydrate(db, A);
      expect(readText(userFile(A, "fitbuddy.json"))).toBe("A");
      expect(readText(userFile(B, "fitbuddy.json"))).toBeNull();
      expect(readText(path.join(dir, "idx", "mcp", "t1"))).toBe(A);
      release(A);
      await hydrate(db, B);
      expect(readText(userFile(A, "fitbuddy.json"))).toBeNull(); // A's rows left memory
      expect(readText(userFile(B, "fitbuddy.json"))).toBe("B");
      writeText(userFile(B, "fitbuddy.json"), "B2");
      await flush(db);
      expect(db.rows.get(`users/${B}/fitbuddy.json`)).toBe("B2");
      release(B);
    } finally {
      useMemoryStore(false);
    }
  });

  it("keeps a user's rows while their request is still running", async () => {
    useMemoryStore(true);
    try {
      const db = fakeDb(new Map([[`users/${A}/fitbuddy.json`, "A"], [`users/${B}/fitbuddy.json`, "B"]]));
      await hydrate(db, A); // A's request starts (e.g. waiting on its body)
      await hydrate(db, B); // B's request runs in the same isolate meanwhile
      expect(readText(userFile(A, "fitbuddy.json"))).toBe("A");
      release(B);
      release(A);
      await hydrate(db, null);
      expect(readText(userFile(A, "fitbuddy.json"))).toBeNull();
    } finally {
      useMemoryStore(false);
    }
  });

  it("a failed D1 read does not pin a user's rows in memory", async () => {
    useMemoryStore(true);
    try {
      const db = fakeDb(new Map([[`users/${A}/fitbuddy.json`, "A"]]));
      await hydrate(db, A);
      release(A);
      const broken = { prepare: () => ({ bind: () => ({ all: async () => Promise.reject(new Error("D1 down")) }) }) };
      await expect(hydrate(broken, A)).rejects.toThrow("D1 down"); // releases itself; the caller must not release
      await hydrate(fakeDb(new Map()), B);
      expect(readText(userFile(A, "fitbuddy.json"))).toBeNull(); // A is not counted as active any more
      release(B);
    } finally {
      useMemoryStore(false);
    }
  });
});
