// Voice coach. With OPENAI_API_KEY on the server: GPT-Live over WebRTC (mic in, voice out), and one short
// text event per rep via session.commentary.append. Without it (or if it fails): browser speech with
// local Manglish lines. Video never leaves the device; only text like "rep 7 of 10" is sent.
import * as store from "../store.js";

const LINES = {
  start: ["Ready, eda? Let's go!", "Come on machane, easy start!", "Poli! Let's move!"],
  rep: ["Kidu!", "Poli!", "Adipoli!", "Nice one, eda!", "Super!", "Keep going, mone!"],
  half: ["Halfway, eda! Poli!", "Half done. Kidu form!"],
  last: ["Last one! Adipoli!", "One more, eda!"],
  done: ["Poli! All done!", "Adipoli! Chaya earned!", "Kidu! Back to work, champ!"],
};
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

class Coach {
  constructor() {
    this.mode = "off"; // 'live' | 'speech' | 'off'
    this.peer = null;
    this.events = null;
    this.mic = null;
    this.ready = false;
    this.audio = null;
    this.onStatus = () => {};
    this.lastSpoken = 0;
  }

  get enabled() {
    return store.get().settings?.voice !== false;
  }

  /** Call from a user gesture (button tap) so mic and audio are allowed. */
  async start({ name, onStatus } = {}) {
    this.onStatus = onStatus ?? (() => {});
    if (!this.enabled) {
      this.mode = "off";
      return this.mode;
    }
    const voiceAvailable = await fetch("/api/health")
      .then((r) => r.json())
      .then((j) => Boolean(j.voice))
      .catch(() => false);
    if (voiceAvailable) {
      try {
        await this.connectLive(name);
        this.mode = "live";
        this.onStatus("live");
        return this.mode;
      } catch (err) {
        console.warn("[coach] GPT-Live unavailable, using browser speech", err);
        this.cleanupLive();
      }
    }
    this.mode = "speechSynthesis" in window ? "speech" : "off";
    this.onStatus(this.mode);
    return this.mode;
  }

  async connectLive(name) {
    const peer = new RTCPeerConnection();
    this.peer = peer;
    this.audio = new Audio();
    this.audio.autoplay = true;
    peer.addEventListener("track", (e) => {
      this.audio.srcObject = new MediaStream([e.track]);
      this.audio.play().catch(() => {});
    });
    this.mic = await navigator.mediaDevices.getUserMedia({ audio: true });
    for (const track of this.mic.getAudioTracks()) peer.addTrack(track, this.mic);

    const started = new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("GPT-Live did not start")), 15000);
      this.events = peer.createDataChannel("oai-events");
      this.events.addEventListener("message", ({ data }) => {
        const ev = JSON.parse(data);
        if (ev.type === "session.started") {
          clearTimeout(timer);
          this.ready = true;
          resolve();
        } else if (ev.type === "session.closed") {
          this.cleanupLive();
        } else if (ev.type === "error") {
          console.warn("[coach] live error", ev);
        }
      });
    });

    const offer = await peer.createOffer();
    await peer.setLocalDescription(offer);
    await waitForIce(peer);
    const res = await fetch("/api/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sdp: peer.localDescription.sdp,
        name,
        language: store.get().settings?.language ?? "manglish",
      }),
    });
    if (!res.ok) throw new Error(`session ${res.status}`);
    const result = await res.json();
    await peer.setRemoteDescription({ type: "answer", sdp: result.transport.sdp });
    await started;
  }

  sendCommentary(text) {
    if (!this.ready || this.events?.readyState !== "open") return false;
    this.events.send(
      JSON.stringify({
        type: "session.commentary.append",
        event_id: `rep_${Date.now()}`,
        delegation_id: null,
        content: text,
      }),
    );
    return true;
  }

  speak(text, { force = false } = {}) {
    if (this.mode !== "speech") return;
    const now = Date.now();
    if (!force && now - this.lastSpoken < 1800) return; // don't talk over every rep
    this.lastSpoken = now;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-IN";
    u.rate = 1.05;
    u.pitch = 1.1;
    speechSynthesis.speak(u);
  }

  /** Start of an exercise. */
  begin(label, target) {
    if (this.mode === "live") this.sendCommentary(`Starting ${label}: ${target} reps. Hype them up in one line.`);
    else this.speak(`${pick(LINES.start)} ${target} ${label}.`, { force: true });
  }

  /** One event per rep, as in the PRD. */
  rep({ count, target, label, tip }) {
    if (this.mode === "live") {
      this.sendCommentary(`rep ${count} of ${target} · ${label}${tip ? ` · tip: ${tip}` : ""}`);
      return;
    }
    if (count === target) return; // 'done' line covers it
    if (tip) this.speak(tip);
    else if (count === target - 1) this.speak(pick(LINES.last));
    else if (count === Math.floor(target / 2)) this.speak(pick(LINES.half));
    else if (count % 3 === 0) this.speak(pick(LINES.rep));
  }

  tip(text) {
    if (this.mode === "live") this.sendCommentary(`form tip: ${text}`);
    else this.speak(text);
  }

  done(summary) {
    if (this.mode === "live") this.sendCommentary(`Session done: ${summary}. Celebrate in one line.`);
    else this.speak(pick(LINES.done), { force: true });
  }

  cleanupLive() {
    this.ready = false;
    this.mic?.getTracks().forEach((t) => t.stop());
    this.events?.close();
    this.peer?.close();
    if (this.audio) this.audio.srcObject = null;
    this.peer = this.events = this.mic = null;
  }

  stop() {
    if (this.mode === "live" && this.events?.readyState === "open") {
      this.events.send(JSON.stringify({ type: "session.close" }));
      setTimeout(() => this.cleanupLive(), 3000);
    } else {
      this.cleanupLive();
    }
    if ("speechSynthesis" in window) setTimeout(() => speechSynthesis.cancel(), 2500);
    this.mode = "off";
  }
}

function waitForIce(peer) {
  if (peer.iceGatheringState === "complete") return Promise.resolve();
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, 3000); // proceed with gathered candidates
    peer.addEventListener("icegatheringstatechange", () => {
      if (peer.iceGatheringState === "complete") {
        clearTimeout(timer);
        resolve();
      }
    });
  });
}

export const coach = new Coach();
