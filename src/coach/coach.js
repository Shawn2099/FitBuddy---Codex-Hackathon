// Voice coach. With OPENAI_API_KEY on the server: GPT-Live over WebRTC (mic in, voice out), and one short
// text event per rep via session.commentary.append. Without it (or if it fails): browser speech with
// local Manglish lines. Video never leaves the device; only text like "rep 7 of 10" is sent.
import * as store from "../store.js";
import { hasKey } from "../openai-key.js";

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
    this.tools = {}; // name -> (args) => result; run in the browser when the buddy asks for an app action
    this.onTranscript = () => {};
    this.onEvent = () => {};
    this.pending = 0;
    this.analyser = null;
    this.callMode = "workout";
  }

  get enabled() {
    return store.get().settings?.voice !== false;
  }

  /** Call from a user gesture (button tap) so mic and audio are allowed. */
  async start({ name, onStatus, mode = "workout", context = "", tools = {}, onTranscript, onEvent } = {}) {
    this.onStatus = onStatus ?? (() => {});
    this.callMode = mode;
    this.micError = null; // set when the browser refused the microphone (blocked, missing, busy)
    this.tools = tools;
    this.onTranscript = onTranscript ?? (() => {});
    this.onEvent = onEvent ?? (() => {});
    if (!this.enabled) {
      this.mode = "off";
      return this.mode;
    }
    const voiceAvailable = await fetch("/api/health")
      .then((r) => r.json())
      .then((j) => Boolean(j.voice || hasKey()))
      .catch(() => false);
    if (voiceAvailable) {
      try {
        await this.connectLive(name, { mode, context });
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

  async connectLive(name, { mode = "workout", context = "" } = {}) {
    const peer = new RTCPeerConnection();
    this.peer = peer;
    this.audio = new Audio();
    this.audio.autoplay = true;
    peer.addEventListener("track", (e) => {
      const stream = new MediaStream([e.track]);
      this.audio.srcObject = stream;
      this.audio.play().catch(() => {});
      this.watchLevel(stream);
    });
    try {
      this.mic = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      this.micError = err ?? new Error("mic");
      throw err;
    }
    for (const track of this.mic.getAudioTracks()) peer.addTrack(track, this.mic);

    const started = new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("GPT-Live did not start")), 15000);
      this.events = peer.createDataChannel("oai-events");
      this.events.addEventListener("message", ({ data }) => {
        const ev = JSON.parse(data);
        this.handleEvent(ev);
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

    started.catch(() => {}); // if the session call fails first, the timeout must not surface as an unhandled error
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
        tone: store.get().settings?.tone ?? "chill",
        voice: store.get().settings?.buddyVoice,
        mode,
        context,
      }),
    });
    if (!res.ok) throw new Error(`session ${res.status}`);
    const result = await res.json();
    await peer.setRemoteDescription({ type: "answer", sdp: result.transport.sdp });
    await started;
  }

  /** Transcripts and function calls from the data channel. Function-call flow adapted from openai/openai-realtime-agents (MIT). */
  handleEvent(ev) {
    this.onEvent(ev);
    if (ev.type === "session.input_transcript.delta") this.onTranscript("user", ev.delta ?? "");
    else if (ev.type === "session.output_transcript.delta") this.onTranscript("buddy", ev.delta ?? "");
    else if (ev.type === "response.event" && ev.event?.type === "response.output_item.done" && ev.event.item?.type === "function_call") {
      this.runTool(ev.event.item);
    }
  }

  async runTool(item) {
    this.pending++;
    let out;
    try {
      const fn = this.tools[item.name];
      if (!fn) throw new Error(`unknown tool ${item.name}`);
      out = { ok: true, ...(await fn(JSON.parse(item.arguments || "{}"))) };
    } catch (err) {
      out = { ok: false, error: String(err?.message ?? err) };
    }
    if (this.events?.readyState === "open") {
      this.events.send(
        JSON.stringify({
          type: "response.item.create",
          event_id: `out_${item.call_id}`,
          item: { type: "function_call_output", call_id: item.call_id, output: JSON.stringify(out) },
        }),
      );
    }
    // One continue per batch of calls, once every result is in.
    if (--this.pending === 0 && this.events?.readyState === "open") {
      this.events.send(JSON.stringify({ type: "response.create", event_id: `cont_${Date.now()}` }));
    }
  }

  /** Voice level 0..1 of the buddy's audio, for the pulsing avatar. */
  watchLevel(stream) {
    try {
      const ctx = new AudioContext();
      const src = ctx.createMediaStreamSource(stream);
      this.analyser = ctx.createAnalyser();
      this.analyser.fftSize = 256;
      src.connect(this.analyser);
      this.levelCtx = ctx;
    } catch {
      this.analyser = null;
    }
  }

  level() {
    if (!this.analyser) return 0;
    const buf = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(buf);
    let sum = 0;
    for (const v of buf) sum += v;
    return Math.min(1, sum / buf.length / 90);
  }

  /** Mute or unmute the microphone (the call's mute button). */
  setMuted(muted) {
    this.mic?.getAudioTracks().forEach((t) => (t.enabled = !muted));
  }

  /** End now, without the polite delay of stop(). */
  hangUp() {
    this.cleanupLive();
    this.levelCtx?.close().catch(() => {});
    this.analyser = this.levelCtx = null;
    this.mode = "off";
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
    this.sayAudio?.pause();
    speechSynthesis.cancel();
    this.say(text);
  }

  /** Text-only mode: a natural server voice; the robotic browser voice only if the request fails. */
  async say(text) {
    const seq = (this.saySeq = (this.saySeq ?? 0) + 1);
    try {
      const res = await fetch("/api/voice/say", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, voice: store.get().settings?.buddyVoice }),
      });
      if (!res.ok) throw new Error(`say ${res.status}`);
      const url = URL.createObjectURL(await res.blob());
      if (seq !== this.saySeq || this.mode !== "speech") return URL.revokeObjectURL(url);
      const audio = new Audio(url);
      audio.onended = () => URL.revokeObjectURL(url);
      this.sayAudio = audio;
      await audio.play();
    } catch {
      if (seq !== this.saySeq || this.mode !== "speech" || !("speechSynthesis" in window)) return;
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "en-IN";
      u.rate = 1.05;
      u.pitch = 1.1;
      speechSynthesis.speak(u);
    }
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
    this.levelCtx?.close().catch(() => {});
    this.levelCtx = this.analyser = null;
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
    this.sayAudio?.pause();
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
