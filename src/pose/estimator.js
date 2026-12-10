// MediaPipe Pose Landmarker wrapper, running fully in the browser with the model and WASM served locally.
// Adapted from ShuyaoGao/pose-fitness-coach src/poseEstimator.js (MIT): GPU first, CPU fallback.
import { FilesetResolver, PoseLandmarker } from "@mediapipe/tasks-vision";

const WASM_PATH = "/mediapipe-wasm";
const MODEL_URL = "/models/pose_landmarker_lite.task";

let visionPromise;
export function vision() {
  visionPromise ??= FilesetResolver.forVisionTasks(WASM_PATH);
  return visionPromise;
}

function hasWebGL2() {
  try {
    return Boolean(document.createElement("canvas").getContext("webgl2"));
  } catch {
    return false;
  }
}

async function create(delegate) {
  return PoseLandmarker.createFromOptions(await vision(), {
    baseOptions: { modelAssetPath: MODEL_URL, delegate },
    runningMode: "VIDEO",
    numPoses: 1,
    minPoseDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5,
  });
}

let shared;
/** One landmarker per page; creating it takes a second or two. */
export async function getPoseEstimator() {
  if (shared) return shared;
  let landmarker;
  let delegate = "CPU";
  if (hasWebGL2()) {
    try {
      landmarker = await create("GPU");
      delegate = "GPU";
    } catch (err) {
      console.warn("[pose] GPU failed, using CPU", err);
    }
  }
  landmarker ??= await create("CPU");
  let lastTs = 0;
  shared = {
    delegate,
    /** Returns the 33 landmarks of the first person, or null. */
    detect(video, now = performance.now()) {
      const ts = Math.max(now, lastTs + 1); // timestamps must strictly increase
      lastTs = ts;
      const result = landmarker.detectForVideo(video, ts);
      return result.landmarks?.[0] ?? null;
    },
  };
  return shared;
}

export const CONNECTIONS = PoseLandmarker.POSE_CONNECTIONS;
