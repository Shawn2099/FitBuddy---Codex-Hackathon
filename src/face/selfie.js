// Wobble-head maker: find the face in a selfie with MediaPipe FaceDetector (on device) and cut a round head.
// Follows google-ai-edge/mediapipe-samples-web face detector usage (Apache-2.0). The photo never leaves the device.
import { FaceDetector } from "@mediapipe/tasks-vision";
import { vision } from "../pose/estimator.js";

let detectorPromise;
function detector() {
  detectorPromise ??= vision().then((v) =>
    FaceDetector.createFromOptions(v, {
      baseOptions: { modelAssetPath: "/models/blaze_face_short_range.tflite" },
      runningMode: "IMAGE",
    }),
  );
  return detectorPromise;
}

/**
 * Grab the current video frame, crop a padded square around the face, return a 256px JPEG data URL.
 * Falls back to a centre crop when no face is found.
 * @param {HTMLVideoElement} video
 */
export async function captureHead(video, { mirror = true } = {}) {
  const frame = document.createElement("canvas");
  frame.width = video.videoWidth;
  frame.height = video.videoHeight;
  const fctx = frame.getContext("2d");
  if (mirror) {
    fctx.translate(frame.width, 0);
    fctx.scale(-1, 1);
  }
  fctx.drawImage(video, 0, 0);

  let box = null;
  try {
    const det = await detector();
    const face = det.detect(frame).detections?.[0]?.boundingBox;
    if (face) box = face;
  } catch (err) {
    console.warn("[selfie] face detector unavailable, centre crop", err);
  }
  const side = box ? Math.max(box.width, box.height) * 1.9 : Math.min(frame.width, frame.height) * 0.7;
  const cx = box ? box.originX + box.width / 2 : frame.width / 2;
  const cy = box ? box.originY + box.height / 2 - box.height * 0.15 : frame.height / 2;

  const out = document.createElement("canvas");
  out.width = out.height = 256;
  const octx = out.getContext("2d");
  octx.beginPath();
  octx.arc(128, 128, 128, 0, Math.PI * 2);
  octx.clip();
  octx.drawImage(frame, cx - side / 2, cy - side / 2, side, side, 0, 0, 256, 256);
  return { dataUrl: out.toDataURL("image/jpeg", 0.85), foundFace: Boolean(box) };
}
