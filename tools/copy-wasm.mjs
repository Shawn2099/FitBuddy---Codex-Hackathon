// Copies the MediaPipe WASM runtime from node_modules into public/ so the app works offline.
// Adapted from ShuyaoGao/pose-fitness-coach (MIT). Output is gitignored.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = path.join(root, "node_modules", "@mediapipe", "tasks-vision", "wasm");
const dst = path.join(root, "public", "mediapipe-wasm");
fs.mkdirSync(dst, { recursive: true });
for (const f of fs.readdirSync(src)) {
  const from = path.join(src, f);
  const to = path.join(dst, f);
  if (!fs.existsSync(to) || fs.statSync(to).size !== fs.statSync(from).size) fs.copyFileSync(from, to);
}
console.log("public/mediapipe-wasm ready");
