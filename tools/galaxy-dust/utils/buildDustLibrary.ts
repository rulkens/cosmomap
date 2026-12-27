import { DUST_LIBRARY_STEP } from '../data/dustLibraryStep.constants';
import { DUST_LIBRARY_UNKNOWN } from '../data/dustLibraryUnknown.constants';
import type { GalaxyDustGuideParts } from '../@types/GalaxyDustGuideParts';
import type { GalaxyDustLibrary } from '../@types/GalaxyDustLibrary';
import { dustRingExcess } from './dustRingExcess';

const median = (values: number[]) => values.sort((a, b) => a - b)[values.length >> 1];

export function buildDustLibrary(
  parts: readonly GalaxyDustGuideParts[],
  az: number,
  rings: number,
): GalaxyDustLibrary {
  const profile: number[] = [];
  for (let ring = 0; ring < rings; ring++) {
    const levels = parts.map((one) => one.profile[ring]!).filter((level) => !Number.isNaN(level));
    // The median: one galaxy's starburst nucleus must not light every centre.
    profile.push(median(levels) ?? profile[ring - 1] ?? 0);
  }
  return {
    az,
    rings,
    armGain: median(parts.map((one) => one.armGain).filter((gain) => !Number.isNaN(gain))) ?? 1,
    profile,
    excess: Array.from(dustRingExcess(parts, rings)),
    patches: parts.map((one) =>
      Array.from(one.residual, (value, cell) =>
        one.known[cell]
          ? Math.max(-127, Math.min(127, Math.round(value / DUST_LIBRARY_STEP)))
          : DUST_LIBRARY_UNKNOWN,
      ),
    ),
  };
}
