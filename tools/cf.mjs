// Cloudflare (free plan) helper. Usage: node tools/cf.mjs <setup|deploy|seed|dev>
//   setup  - create the D1 database (once) and write its id into wrangler.jsonc, then create the table
//   deploy - build the app, copy voice previews, apply D1 migrations, deploy the Worker
//   seed   - copy this laptop's shared data/ (push keys + subscriptions, custom voices, places cache) into D1, once
//   dev    - build and run the Worker locally (wrangler dev, local D1, secrets from .dev.vars)
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const CONFIG = "wrangler.jsonc";
const DB = "fitbuddy";
const wrangler = (args, opts = {}) => execFileSync("npx", ["wrangler", ...args], { stdio: "inherit", ...opts });
const wranglerOut = (args) => execFileSync("npx", ["wrangler", ...args], { encoding: "utf8", stdio: ["inherit", "pipe", "inherit"] });
const run = (cmd, args) => execFileSync(cmd, args, { stdio: "inherit" });

function build() {
  run("node", ["tools/embed-pages.mjs"]);
  run("npm", ["run", "build", "--silent"]);
  // Voice previews are made on the laptop (ffmpeg + GPT-Live); the Worker serves these copies.
  const src = "data/voice-previews";
  if (fs.existsSync(src)) {
    fs.mkdirSync("dist/voice-previews", { recursive: true });
    for (const f of fs.readdirSync(src).filter((f) => f.endsWith(".mp3"))) fs.copyFileSync(path.join(src, f), path.join("dist/voice-previews", f));
  }
}

function setup() {
  let cfg = fs.readFileSync(CONFIG, "utf8");
  if (cfg.includes("REPLACE_WITH_D1_ID")) {
    const out = wranglerOut(["d1", "create", DB]);
    const id = /"?database_id"?\s*[:=]\s*"([0-9a-f-]{36})"/.exec(out)?.[1];
    if (!id) throw new Error(`Could not read the new database id from:\n${out}`);
    cfg = cfg.replace("REPLACE_WITH_D1_ID", id);
    fs.writeFileSync(CONFIG, cfg);
    console.log(`D1 database "${DB}" created: ${id}`);
  } else console.log("D1 database already set in wrangler.jsonc");
  wrangler(["d1", "migrations", "apply", DB, "--remote"]);
  console.log("\nNext: set the secrets (each asks for the value):");
  console.log("  npx wrangler secret put OPENAI_API_KEY");
  console.log("  npx wrangler secret put FITBUDDY_PIN      (6-8 digits; the passcode for your link)");
  console.log("Then: npm run cf:deploy");
}

function deploy() {
  build();
  wrangler(["d1", "migrations", "apply", DB, "--remote"]);
  wrangler(["deploy"]);
}

// Shared files only. Per-user data (snapshot, partner link, ChatGPT token, Google Health) belongs to a browser's
// fb_uid cookie, which the cloud copy does not have, so it is not copied. Not pin/gate secret either (use secrets).
const SEED = ["push.json", "vapid.json", "voice.json", "voice-variants.json", "places-cache.json"];
const sql = (s) => `'${String(s).replace(/'/g, "''")}'`;

function seed(remote = true) {
  const rows = SEED.filter((f) => fs.existsSync(path.join("data", f))).map((f) => [f, fs.readFileSync(path.join("data", f), "utf8")]);
  if (!rows.length) return console.log("Nothing in data/ to copy.");
  const file = path.join(fs.mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "fitbuddy-seed-")), "seed.sql");
  fs.writeFileSync(file, rows.map(([k, v]) => `INSERT INTO kv (k, v) VALUES (${sql(k)}, ${sql(v)}) ON CONFLICT(k) DO UPDATE SET v = excluded.v;`).join("\n"), { mode: 0o600 });
  try {
    wrangler(["d1", "execute", DB, remote ? "--remote" : "--local", "--file", file]);
    console.log(`Copied to D1: ${rows.map(([k]) => k).join(", ")}`);
  } finally {
    fs.rmSync(path.dirname(file), { recursive: true, force: true });
  }
}

function dev() {
  build();
  wrangler(["d1", "migrations", "apply", DB, "--local"]);
  if (!fs.existsSync(".dev.vars")) console.log("Tip: put FITBUDDY_PIN=... and OPENAI_API_KEY=... in .dev.vars (gitignored).");
  wrangler(["dev", "--test-scheduled"]);
}

const cmd = process.argv[2];
const jobs = { setup, deploy, seed: () => seed(!process.argv.includes("--local")), dev };
if (!jobs[cmd]) {
  console.log("Usage: node tools/cf.mjs <setup|deploy|seed|dev>");
  process.exit(1);
}
jobs[cmd]();
