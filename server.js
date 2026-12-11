// FitBuddy on the laptop: the API (server/app.js) + Vite app, local-network HTTPS, push timers.
// On Cloudflare the same API runs from worker/index.js instead.
import fs from "node:fs";
import https from "node:https";
import express from "express";
import ViteExpress from "vite-express";
import qrcode from "qrcode-terminal";
import { lanAddresses, lanCert } from "./lan.js";
import { createApp } from "./server/app.js";
import { announce } from "./server/mcp.js";
import { currentPin } from "./server/gate.js";
import { startScheduler } from "./server/push.js";

export { TOOLS, coachInstructions } from "./server/app.js";

if (fs.existsSync(".env")) process.loadEnvFile(".env");

const PORT = Number(process.env.PORT ?? 3000);
const HTTPS_PORT = Number(process.env.HTTPS_PORT ?? 3443); // 0 turns local-network HTTPS off

/**
 * DNS-rebinding guard: a web page on an attacker's hostname that resolves to 127.0.0.1 would otherwise reach this
 * server as "localhost" (and read the passcode from /api/share). Only names this laptop really answers to pass.
 */
export function allowedHost(hostHeader, headers = {}, { lan = lanAddresses(), publicUrl = process.env.PUBLIC_URL } = {}) {
  let name;
  try {
    name = new URL(`http://${String(hostHeader ?? "")}`).hostname.toLowerCase();
  } catch {
    return false;
  }
  if (!hostHeader || !name) return false;
  if (["localhost", "127.0.0.1", "[::1]"].includes(name) || lan.includes(name)) return true;
  if (publicUrl) {
    try {
      if (new URL(publicUrl).hostname.toLowerCase() === name) return true;
    } catch {
      /* bad PUBLIC_URL: ignore */
    }
  }
  return Boolean(headers["cf-connecting-ip"]) && name.endsWith(".trycloudflare.com");
}

export function hostGuard(req, res, next) {
  if (allowedHost(req.headers.host, req.headers)) return next();
  res.status(403).type("text").send("Unknown host");
}

const app = express();
app.use(hostGuard);
app.use(createApp());

if (process.env.NODE_ENV !== "test") {
  console.log(`Passcode for the public link: ${currentPin()}`);
  setTimeout(() => announce(PORT), 800);
  startScheduler();
  ViteExpress.listen(app, PORT, () => {
    console.log(`FitBuddy on this laptop: http://localhost:${PORT}`);
  });
  if (HTTPS_PORT) {
    try {
      const lan = https.createServer(lanCert(), app);
      // Another FitBuddy (or anything) on this port must not take the whole server down.
      lan.on("error", (err) => console.warn(`Local-network HTTPS is off (port ${HTTPS_PORT}): ${err.code || err.message}`));
      lan.listen(HTTPS_PORT, "0.0.0.0", () => {
        const urls = lanAddresses().map((ip) => `https://${ip}:${HTTPS_PORT}`);
        if (!urls.length) return console.log("No Wi-Fi/LAN address found: connect to a network to use FitBuddy on your phone.");
        console.log(`\nOn your phone or any device on this Wi-Fi:\n  ${urls.join("\n  ")}`);
        console.log('(First visit shows "not private": tap Advanced -> Proceed. The camera needs this HTTPS link.)\n');
        qrcode.generate(urls[0], { small: true });
      });
    } catch (err) {
      console.warn("Local-network HTTPS is off:", err.message);
    }
  }
}

export { app };
