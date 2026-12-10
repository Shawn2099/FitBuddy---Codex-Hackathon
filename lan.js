// Local-network access: phones need HTTPS for the camera, so the server also listens on HTTPS with a
// self-signed certificate made here (openssl) for this laptop's Wi-Fi addresses. Each device shows a
// one-time "not private" warning: tap Advanced -> Proceed. The certificate stays in .cert/ (gitignored).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

const DIR = path.resolve(".cert");

/** IPv4 addresses other devices can reach (skips loopback and Docker bridges). */
export function lanAddresses() {
  return Object.entries(os.networkInterfaces())
    .filter(([name]) => !/^(docker|br-|veth|virbr|lo)/.test(name))
    .flatMap(([, list]) => list ?? [])
    .filter((a) => a.family === "IPv4" && !a.internal)
    .map((a) => a.address);
}

/** Key + cert covering localhost and the current LAN addresses; regenerated when the addresses change. */
export function lanCert() {
  const ips = ["127.0.0.1", ...lanAddresses()];
  const key = path.join(DIR, "key.pem");
  const cert = path.join(DIR, "cert.pem");
  const stamp = path.join(DIR, "ips.txt");
  const want = ips.join(",");
  if (!fs.existsSync(cert) || !fs.existsSync(stamp) || fs.readFileSync(stamp, "utf8") !== want) {
    fs.mkdirSync(DIR, { recursive: true });
    const san = ["DNS:localhost", `DNS:${os.hostname()}.local`, ...ips.map((ip) => `IP:${ip}`)].join(",");
    execFileSync(
      "openssl",
      ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "825", "-keyout", key, "-out", cert, "-subj", "/CN=FitBuddy local", "-addext", `subjectAltName=${san}`],
      { stdio: "ignore" },
    );
    fs.writeFileSync(stamp, want);
  }
  return { key: fs.readFileSync(key), cert: fs.readFileSync(cert) };
}
