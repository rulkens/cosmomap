import type { GalaxyParams } from '../../../../src/@types/galaxy/GalaxyParams';
import type { GalaxySliderSpec } from '../../@types/data/GalaxySliderSpec';
import { readGalaxyParam } from './readGalaxyParam';

/**
 * A section's own galaxy values, read off the slider list that renders it, so the copy payload
 * cannot drift from what shows. A reseed button's seed comes along: the look needs it.
 */
export function galaxyParamValues(
  galaxy: GalaxyParams,
  specs: readonly GalaxySliderSpec[],
): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  for (const spec of specs) {
    values[spec.key] = readGalaxyParam(galaxy, spec.key);
    if (spec.seedKey) values[spec.seedKey] = readGalaxyParam(galaxy, spec.seedKey);
  }
  return values;
}
