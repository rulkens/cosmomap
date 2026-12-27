import type { GalaxyParams } from '../../../../src/@types/galaxy/GalaxyParams';
import { classifyHubbleType } from '../../../../src/services/engine/galaxyGenerator/shared/classifyHubbleType';
import { mulberry32 } from '../../../../packages/shared/src/utils/random/mulberry32';
import { MILKY_WAY_GALAXY_PARAMS } from '../../../../src/data/milkyWay/milkyWayGalaxyParams';
import { FIELD_RANDOM_RANGES } from './fieldRandomRanges.constants';
import { GALAXY_LEGACY_PARAM_KEYS } from './galaxyLegacyParamKeys';

/** origin/main's Randomize for a type already picked: every knob uniform in its range. */
export function fieldRandomParams(type: string, seed: number): GalaxyParams {
  const rng = mulberry32(seed);
  const shared: Record<string, number> = {};
  const legacy: Record<string, number> = {};
  for (const [key, min, max, step] of FIELD_RANDOM_RANGES) {
    const value = Math.round((min + rng() * (max - min)) / step) * step;
    const own = (GALAXY_LEGACY_PARAM_KEYS as ReadonlySet<string>).has(key) ? legacy : shared;
    own[key] = Math.min(max, Math.max(min, value));
  }
  legacy.hii = rng() * (classifyHubbleType(type) === 'irregular' ? 0.5 : 2);
  for (const key of ['asymSeed', 'clumpSeed', 'waveSeed']) shared[key] = (rng() * 1e9) | 0;
  // Over the booted params, as main merges: the size, arm ages and bar angle stay.
  const booted = MILKY_WAY_GALAXY_PARAMS;
  return {
    type,
    shared: { ...booted.shared, ...shared },
    legacy: { ...booted.legacy, ...legacy },
  };
}
