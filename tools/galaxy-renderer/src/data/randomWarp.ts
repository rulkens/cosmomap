import type { GalaxyCategory } from '../../../../src/@types/galaxy/GalaxyCategory';
import type { GalaxySharedParams } from '../../../../src/@types/galaxy/GalaxySharedParams';
import { warpFromTipAngle } from './warpFromTipAngle';

/** Share of discs warped 2° or more; the rest stay under it. */
const WARPED_SHARE: Partial<Record<GalaxyCategory, number>> = {
  spiral: 0.6,
  barred: 0.6,
  lenticular: 0.05,
};
/** Among the warped: the share rising from 2° to the 3° peak, and the largest angle drawn. */
const RISING_SHARE = 0.4;
const LARGEST_DEGREES = 12;

/**
 * A warp drawn from the statistics of edge-on galaxies' starlight. Reshetnikov & Combes 1998
 * (A&A 337, 9): at least half of spirals are warped, angles peak at 3° and fall as angle^-5
 * above it. Sánchez-Saavedra et al. 2003 (A&A 399, 457): none of 38 lenticulars. Onset near the
 * edge of the bright disc (Ann & Park 2006: 0.9 ± 0.3 R25); a slight leading twist (Briggs 1990).
 */
export function randomWarp(
  rng: () => number,
  category: GalaxyCategory,
): Pick<GalaxySharedParams, 'warpStrength' | 'warpTwist' | 'warpStart'> {
  const share = WARPED_SHARE[category];
  // Four draws whatever the outcome, so one galaxy's warp never shifts the draws after it.
  const [warped, shape, size, turn] = [rng(), rng(), rng(), rng()];
  if (share === undefined) return { warpStrength: 0, warpTwist: 0 };
  let degrees: number;
  if (warped >= share) {
    // A lenticular the survey calls unwarped is flat; a spiral has its small share of bend.
    degrees = category === 'lenticular' ? 0 : 2 * size;
  } else if (shape < RISING_SHARE) {
    degrees = 2 + Math.sqrt(size);
  } else {
    degrees = Math.min(LARGEST_DEGREES, 3 * (1 - size) ** -0.25);
  }
  const start = 0.55 + 0.3 * shape;
  return {
    warpStrength: warpFromTipAngle(degrees, start),
    warpStart: start,
    warpTwist: -0.6 * turn * turn,
  };
}
