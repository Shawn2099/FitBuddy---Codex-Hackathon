// Downscale photos in the browser before upload: photos leave the device only as a small JPEG.

/** Draw a source (video, image, bitmap) onto a canvas no larger than maxSide and return a JPEG data URL. */
export function toJpeg(source, maxSide = 1024, quality = 0.82) {
  const w = source.videoWidth || source.naturalWidth || source.width;
  const h = source.videoHeight || source.naturalHeight || source.height;
  const scale = Math.min(1, maxSide / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w * scale));
  canvas.height = Math.max(1, Math.round(h * scale));
  canvas.getContext("2d").drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", quality);
}

export async function fileToJpeg(file, maxSide = 1024) {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    return toJpeg(bitmap, maxSide);
  } finally {
    bitmap.close?.();
  }
}

/** Shrink a data URL to a thumbnail under maxBytes (about 20 KB by default). */
export async function thumbOf(dataUrl, maxBytes = 20000) {
  const img = new Image();
  img.src = dataUrl;
  await img.decode();
  for (const side of [160, 128, 96, 72]) {
    for (const q of [0.7, 0.5, 0.35]) {
      const out = toJpeg(img, side, q);
      if (out.length * 0.75 <= maxBytes) return out;
    }
  }
  return toJpeg(img, 48, 0.3);
}
