import { gaussianBlur } from '../filter/gaussianBlur';
import { TRACE_BACKGROUND_SIGMA } from '../structureTrace.constants';

/**
 * Each cell's excess over the blurred brightness around it, so arms at any radius read on one
 * scale without the radial profile or a bright neighbour ring deciding it.
 */
export function localContrast(
  clean: Float32Array,
  polarity: 'bright' | 'dark',
  excluded: Uint8Array,
): Float32Array {
  const seen = Float32Array.from(excluded, (v) => (v ? 0 : 1));
  const light = gaussianBlur(
    clean.map((v, i) => v * seen[i]!),
    TRACE_BACKGROUND_SIGMA,
  );
  const weight = gaussianBlur(seen, TRACE_BACKGROUND_SIGMA);
  let total = 0;
  let count = 0;
  clean.forEach((v, i) => {
    total += v * seen[i]!;
    count += seen[i]!;
  });
  // Keeps the faint outskirts from dividing noise by nearly nothing.
  const floor = (0.1 * total) / Math.max(1, count) + 1e-12;
  const sign = polarity === 'dark' ? -1 : 1;
  return clean.map((v, i) => {
    const background = light[i]! / (weight[i]! + 1e-9);
    const excess = (sign * (v - background)) / (background + floor);
    return excluded[i] ? 0 : Math.min(3, Math.max(-1, excess));
  });
}
