import { DUST_ANNULUS } from '../dustScore.constants';

const BINS = 24;

/**
 * Azimuthal mean of the column per radius bin over its annulus mean, and the ring-wise
 * arm-interarm contrast (p90 - p10) / mean of the arm-scale smoothed map. A bin with no
 * measured pixel reads -1.
 */
export function ringStatistics(
  column: Float32Array,
  armScale: Float32Array,
  mask: Uint8Array,
  workRadius: number,
): { radial: number[]; armContrast: number } {
  const [inner, outer] = DUST_ANNULUS;
  const size = Math.sqrt(column.length);
  const half = (size - 1) / 2;
  const sums = new Float64Array(BINS);
  const counts = new Float64Array(BINS);
  const rings: number[][] = Array.from({ length: BINS / 2 }, () => []);
  for (let i = 0; i < column.length; i++) {
    if (!mask[i]) continue;
    const x = (i % size) - half;
    const y = Math.floor(i / size) - half;
    const t = (Math.hypot(x, y) / workRadius - inner) / (outer - inner);
    const bin = Math.min(BINS - 1, Math.max(0, Math.floor(t * BINS)));
    sums[bin]! += column[i]!;
    counts[bin]!++;
    rings[bin >> 1]!.push(armScale[i]!);
  }
  const mean = sums.reduce((a, b) => a + b, 0) / counts.reduce((a, b) => a + b, 0);
  const radial = Array.from(sums, (sum, i) => (counts[i] ? sum / counts[i]! / mean : -1));
  let contrast = 0;
  const measured = rings.filter((ring) => ring.length > 0);
  for (const ring of measured) {
    const sorted = Float32Array.from(ring).sort();
    const ringMean = sorted.reduce((a, b) => a + b, 0) / sorted.length;
    const spread =
      sorted[Math.floor(0.9 * sorted.length)]! - sorted[Math.floor(0.1 * sorted.length)]!;
    contrast += spread / Math.max(ringMean, 1e-6);
  }
  return { radial, armContrast: contrast / measured.length };
}
