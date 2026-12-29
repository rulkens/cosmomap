/**
 * Separable Gaussian with the edge value continued outward (scipy's `mode='nearest'`, truncate 4).
 * Each pass walks memory in order over a padded or clamped line: this is most of a map's CPU time.
 */
export function clampedGaussianBlur(
  src: Float32Array,
  width: number,
  height: number,
  sigma: number,
): Float32Array<ArrayBuffer> {
  const radius = Math.floor(4 * sigma + 0.5);
  const kernel = Float64Array.from({ length: radius + 1 }, (_, k) =>
    Math.exp(-(k * k) / (2 * sigma * sigma)),
  );
  const total = kernel.reduce((sum, v, k) => sum + (k ? 2 * v : v), 0);
  kernel.forEach((v, k) => (kernel[k] = v / total));

  const across = new Float32Array(src.length);
  const line = new Float32Array(width + 2 * radius);
  for (let y = 0; y < height; y++) {
    const row = y * width;
    line.fill(src[row]!, 0, radius);
    line.set(src.subarray(row, row + width), radius);
    line.fill(src[row + width - 1]!, radius + width);
    for (let x = 0; x < width; x++) {
      const at = x + radius;
      let sum = line[at]! * kernel[0]!;
      for (let k = 1; k <= radius; k++) sum += (line[at - k]! + line[at + k]!) * kernel[k]!;
      across[row + x] = sum;
    }
  }

  const out = new Float32Array(src.length);
  const sums = new Float64Array(width);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) sums[x] = across[y * width + x]! * kernel[0]!;
    for (let k = 1; k <= radius; k++) {
      const above = Math.max(y - k, 0) * width;
      const below = Math.min(y + k, height - 1) * width;
      const weight = kernel[k]!;
      for (let x = 0; x < width; x++)
        sums[x]! += (across[above + x]! + across[below + x]!) * weight;
    }
    out.set(sums, y * width);
  }
  return out;
}
