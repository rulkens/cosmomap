/**
 * RMS contrast of each octave of a square image, over its mean: index k holds structure of
 * 2^k..2^(k+1) texels (a 2x2-average pyramid's level k less the level above it).
 */
export function octaveContrast(image: Float32Array, size: number): number[] {
  let mean = 0;
  for (const v of image) mean += v / image.length;
  const out: number[] = [];
  let level = image;
  for (let n = size; n >= 8; n = Math.floor(n / 2)) {
    const half = Math.floor(n / 2);
    const coarse = new Float32Array(half * half);
    let sum = 0;
    for (let y = 0; y < half; y++) {
      for (let x = 0; x < half; x++) {
        const i = 2 * y * n + 2 * x;
        const quad = [level[i]!, level[i + 1]!, level[i + n]!, level[i + n + 1]!];
        const average = (quad[0]! + quad[1]! + quad[2]! + quad[3]!) / 4;
        coarse[y * half + x] = average;
        for (const v of quad) sum += (v - average) ** 2;
      }
    }
    out.push(mean > 0 ? Math.sqrt(sum / (4 * half * half)) / mean : 0);
    level = coarse;
  }
  return out;
}
