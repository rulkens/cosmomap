import type { GalaxyParams } from '../../../../src/@types/galaxy/GalaxyParams';
import type { GalaxySliderKey } from '../../@types/data/GalaxySliderKey';
import { isLegacyGalaxyKey } from './isLegacyGalaxyKey';

/**
 * The whole-bag patch a single-field edit dispatches: `paramsPatched` replaces a bag, so every
 * other field it holds has to ride along.
 */
export function patchGalaxyParam(
  galaxy: GalaxyParams,
  key: GalaxySliderKey,
  value: number | undefined,
): Partial<GalaxyParams> {
  if (isLegacyGalaxyKey(key)) return { legacy: { ...galaxy.legacy, [key]: value } };
  return { shared: { ...galaxy.shared, [key]: value } };
}
