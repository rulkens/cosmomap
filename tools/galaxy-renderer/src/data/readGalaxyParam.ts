import type { GalaxyParams } from '../../../../src/@types/galaxy/GalaxyParams';
import type { GalaxySharedParams } from '../../../../src/@types/galaxy/GalaxySharedParams';
import type { GalaxySliderKey } from '../../@types/data/GalaxySliderKey';
import { isLegacyGalaxyKey } from './isLegacyGalaxyKey';

export function readGalaxyParam(galaxy: GalaxyParams, key: GalaxySliderKey): number | undefined {
  return isLegacyGalaxyKey(key)
    ? galaxy.legacy?.[key]
    : (galaxy.shared[key as keyof GalaxySharedParams] as number | undefined);
}
