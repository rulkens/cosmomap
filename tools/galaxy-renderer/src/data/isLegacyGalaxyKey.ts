import type { GalaxyLegacyParams } from '../../../../src/@types/galaxy/GalaxyLegacyParams';
import type { GalaxySliderKey } from '../../@types/data/GalaxySliderKey';
import { GALAXY_LEGACY_PARAM_KEYS } from './galaxyLegacyParamKeys';

export function isLegacyGalaxyKey(key: GalaxySliderKey): key is keyof GalaxyLegacyParams {
  return (GALAXY_LEGACY_PARAM_KEYS as ReadonlySet<string>).has(key);
}
