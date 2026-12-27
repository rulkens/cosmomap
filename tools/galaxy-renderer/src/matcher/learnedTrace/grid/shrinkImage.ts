/** Area average down by `scale` <= 1; 1 returns the input. */
export function shrinkImage(
  data: Float32Array,
  width: number,
  height: number,
  scale: number,
): { width: number; height: number; data: Float32Array } {
  if (scale >= 1) return { width, height, data };
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));
  const out = new Float32Array(w * h);
  const area = new Float32Array(w * h);
  for (let y = 0; y < height; y++) {
    const row = Math.min(h - 1, Math.floor(((y + 0.5) * h) / height));
    for (let x = 0; x < width; x++) {
      const at = row * w + Math.min(w - 1, Math.floor(((x + 0.5) * w) / width));
      out[at]! += data[y * width + x]!;
      area[at]!++;
    }
  }
  for (let i = 0; i < out.length; i++) out[i]! /= area[i]! || 1;
  return { width: w, height: h, data: out };
}
