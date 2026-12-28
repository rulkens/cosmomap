import type { Vec3 } from '../../../../../../packages/shared/src/@types/math/Vec3';

/**
 * Linear rgb of starlight at a g-r colour (mag), the Sun (0.44) white. The 131 spectra of Pickles
 * (1998, PASP 110, 863) through the SDSS g and r filters and the CIE 1931 2 degree observer (fit
 * of Wyman et al. 2013) into linear sRGB, read off their locus by a local fit 0.06 mag wide.
 */
const RAMP: readonly (readonly [number, number, number, number])[] = [
  [-0.2, 0.44, 0.6, 1.0],
  [0.0, 0.57, 0.7, 1.0],
  [0.15, 0.69, 0.78, 1.0],
  [0.3, 0.83, 0.89, 1.0],
  [0.44, 1.0, 1.0, 1.0],
  [0.55, 1.0, 0.95, 0.87],
  [0.68, 1.0, 0.89, 0.73],
  [0.75, 1.0, 0.86, 0.66],
  [0.9, 1.0, 0.84, 0.54],
  [1.05, 1.0, 0.78, 0.44],
  [1.2, 1.0, 0.74, 0.36],
  [1.4, 1.0, 0.65, 0.28],
];

export function starColourOf(gr: number): Vec3 {
  let above = 1;
  while (above < RAMP.length - 1 && RAMP[above]![0] < gr) above++;
  const [low, ...from] = RAMP[above - 1]!;
  const [high, ...to] = RAMP[above]!;
  const t = Math.min(1, Math.max(0, (gr - low) / (high - low)));
  return [0, 1, 2].map((i) => from[i]! + (to[i]! - from[i]!) * t) as Vec3;
}
