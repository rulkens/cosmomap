import { DUST_GUIDE_FLOOR } from '../data/dustGuideFloor.constants';
import type { GalaxyDustExemplar } from '../@types/GalaxyDustExemplar';
import type { GalaxyDustGuideParts } from '../@types/GalaxyDustGuideParts';
import { dustGuideArmField } from './dustGuideArmField';

/** Coverage from which a cell's value counts as measured. */
const KNOWN_COVERAGE = 0.6;
/** Share of a ring, and of the grid, needed to take its mean or the arm fit from it. */
const RING_SHARE = 0.2;
const FIT_SHARE = 0.15;

export function splitDustGuide(
  { guide, structure }: GalaxyDustExemplar,
  rMin: number,
): GalaxyDustGuideParts {
  const { az, rings, column, coverage } = guide;
  const known = Uint8Array.from(coverage, (share) => (share >= KNOWN_COVERAGE ? 1 : 0));
  let sum = 0;
  let area = 0;
  for (let cell = 0; cell < az * rings; cell++) {
    if (!known[cell]) continue;
    const weight = rMin ** (-2 * (Math.floor(cell / az) / rings));
    sum += weight * column[cell]!;
    area += weight;
  }
  const mean = sum / (area || 1) || 1;
  const value = (cell: number) => Math.log(column[cell]! / mean + DUST_GUIDE_FLOOR);

  const arms = dustGuideArmField(structure, az, rings, rMin);
  const profile = new Float32Array(rings).fill(NaN);
  let cross = 0;
  let square = 0;
  let used = 0;
  for (let ring = 0; ring < rings; ring++) {
    const cells = Array.from({ length: az }, (_, i) => ring * az + i);
    const armMean = cells.reduce((total, cell) => total + arms[cell]!, 0) / az;
    for (const cell of cells) arms[cell]! -= armMean;
    const seen = cells.filter((cell) => known[cell]);
    if (seen.length < RING_SHARE * az) continue;
    const level = seen.reduce((total, cell) => total + value(cell), 0) / seen.length;
    profile[ring] = level;
    for (const cell of seen) {
      cross += arms[cell]! * (value(cell) - level);
      square += arms[cell]! ** 2;
    }
    used += seen.length;
  }
  const fitted = used > FIT_SHARE * az * rings && square > 1e-6;
  const armGain = fitted ? Math.min(2.5, Math.max(0, cross / square)) : NaN;
  const residual = new Float32Array(az * rings);
  for (let cell = 0; cell < az * rings; cell++) {
    const level = profile[Math.floor(cell / az)]!;
    if (known[cell] && !Number.isNaN(level)) {
      residual[cell] = value(cell) - level - (armGain || 0) * arms[cell]!;
    }
  }
  // A ring too sparse for a profile has nothing to subtract from: treat it as unmeasured.
  known.forEach((_, cell) => {
    if (Number.isNaN(profile[Math.floor(cell / az)]!)) known[cell] = 0;
  });
  return { az, rings, mean, profile, armGain, arms, residual, known };
}
