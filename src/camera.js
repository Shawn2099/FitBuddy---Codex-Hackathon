// Camera access with friendly error classification for the help screen.

export class CameraError extends Error {
  constructor(kind, cause) {
    super(kind);
    this.kind = kind; // 'blocked' | 'missing' | 'insecure' | 'busy' | 'unknown'
    this.cause = cause;
  }
}

/** @param {'user'|'environment'} facing */
export async function openCamera(video, facing = "user") {
  if (!window.isSecureContext) throw new CameraError("insecure");
  if (!navigator.mediaDevices?.getUserMedia) throw new CameraError("missing");
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false,
    });
    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;
    await video.play();
    return stream;
  } catch (err) {
    const name = err?.name;
    if (name === "NotAllowedError" || name === "SecurityError") throw new CameraError("blocked", err);
    if (name === "NotFoundError" || name === "OverconstrainedError") throw new CameraError("missing", err);
    if (name === "NotReadableError") throw new CameraError("busy", err);
    throw new CameraError("unknown", err);
  }
}

export function stopCamera(stream) {
  stream?.getTracks().forEach((t) => t.stop());
}
