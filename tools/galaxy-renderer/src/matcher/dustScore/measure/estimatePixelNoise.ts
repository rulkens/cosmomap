import type { DustScoreImage } from '../../../../@types/matcher/DustScoreImage';
import { DUST_ANNULUS } from '../dustScore.constants';

/**
 * Standard deviation of white pixel noise at source resolution (Immerkaer's Laplacian,
 * taken as a median so filament edges do not count). Clipped-black pixels are skipped.
 */
export function estimatePixelNoise(image: DustScoreImage): number {
  const { column, width, height, centerX, centerY, radius, validity } = image;
  const pixels: number[] = [];
  let sum = 0;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const r = Math.hypot(x - centerX, y - centerY) / radius;
      if (r < DUST_ANNULUS[0] || r > DUST_ANNULUS[1]) continue;
      let clean = true;
      for (let dy = -1; clean && validity && dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) clean &&= validity[(y + dy) * width + x + dx]! > 0;
      }
      if (!clean) continue;
      pixels.push(y * width + x);
      sum += column[y * width + x]!;
    }
  }
  const floor = (0.05 * sum) / pixels.length;
  const responses = new Float32Array(pixels.length);
  let count = 0;
  for (const i of pixels) {
    if (column[i]! <= floor) continue;
    const up = i - width;
    const down = i + width;
    responses[count++] = Math.abs(
      column[up - 1]! -
        2 * column[up]! +
        column[up + 1]! -
        2 * column[i - 1]! +
        4 * column[i]! -
        2 * column[i + 1]! +
        column[down - 1]! -
        2 * column[down]! +
        column[down + 1]!,
    );
  }
  if (count === 0) return 0;
  // median |N(0, 6 sigma)| = 0.6745 * 6 sigma.
  return responses.subarray(0, count).sort()[count >> 1]! / (0.6745 * 6);
}
