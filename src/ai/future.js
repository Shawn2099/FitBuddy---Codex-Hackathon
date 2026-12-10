// "Future you": scene list, Manglish captions and a tiny IndexedDB cache (images are too big for localStorage).
export const SCENES = [
  { id: "marine", label: "Marine Drive jog", icon: "directions_run" },
  { id: "turf", label: "Turf football", icon: "sports_soccer" },
  { id: "stairs", label: "Office stairs", icon: "trending_up" },
  { id: "yoga", label: "Yoga at sunrise", icon: "self_improvement" },
];

export const TIPS = [
  "Buddy is finding your sunset spot...",
  "Same you. Just 90 days of streak happier.",
  "Tip: 2 minutes a day beats 2 hours on Sunday.",
  "Adding a little glow. No filters, promise.",
  "Tip: water first, chai second, eda.",
  "Almost there, machane. Good things take time.",
];

const CAPTIONS = {
  marine: "Marine Drive-il ente jog, sunset-nu munpe. 90 day streak = poli!",
  turf: "Turf-il goal adikkan ready! 90 day streak, kidu form.",
  stairs: "Lift venda, stairs mathi. 90 day streak-nte glow!",
  yoga: "Sunrise, shanthi, streak. 90 days kondu ithra maatham!",
};

export const captionFor = (scene) => CAPTIONS[scene] ?? CAPTIONS.marine;
export const isScene = (id) => SCENES.some((s) => s.id === id);

const DB = "fitbuddy-future";
const open = () =>
  new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore("kv");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

export async function cacheGet(key) {
  try {
    const db = await open();
    return await new Promise((resolve) => {
      const r = db.transaction("kv").objectStore("kv").get(key);
      r.onsuccess = () => resolve(r.result ?? null);
      r.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function cacheSet(key, value) {
  try {
    const db = await open();
    db.transaction("kv", "readwrite").objectStore("kv").put(value, key);
  } catch {
    /* private mode: cache is a nice-to-have */
  }
}

/** The onboarding selfie is a round head cut-out (black corners once saved as JPEG): paint it on a soft background first. */
export async function flattenSelfie(dataUrl) {
  const img = new Image();
  img.src = dataUrl;
  await img.decode();
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const x = c.getContext("2d");
  x.fillStyle = "#d9f3ee";
  x.fillRect(0, 0, 512, 512);
  x.beginPath();
  x.arc(256, 256, 252, 0, Math.PI * 2);
  x.clip();
  x.drawImage(img, 0, 0, 512, 512);
  return c.toDataURL("image/jpeg", 0.88);
}
