import type { GalaxyParams } from '../../../../src/@types/galaxy/GalaxyParams';
import { classifyHubbleType } from '../../../../src/services/engine/galaxyGenerator/shared/classifyHubbleType';
import { MILKY_WAY_GALAXY_PARAMS } from '../../../../src/data/milkyWay/milkyWayGalaxyParams';

/** origin/main's `hubbleTypePatch`, over the params it boots with: what its type chips draw. */
export function fieldTypeParams(type: string): GalaxyParams {
  const category = classifyHubbleType(type);
  let shared = {};
  let legacy = {};
  if (category === 'lenticular') legacy = { spriteDust: 0.15 };
  if (category === 'elliptical') legacy = { spriteDust: 0 };
  if (category === 'irregular') legacy = { hii: 0.1 };
  if (category === 'spiral' || category === 'barred') {
    // Hubble stage a→c: bulge shrinks, arms loosen, star formation rises.
    const stage = type[type.length - 1];
    if (stage === 'a') {
      shared = { bulgeSize: 1.1, armWinding: 0.24, youngStars: 0.4 };
      legacy = { armStrength: 0.9, hii: 0.7 };
    } else if (stage === 'b') {
      shared = { bulgeSize: 0.7, armWinding: 0.5, youngStars: 0.6 };
      legacy = { armStrength: 1.1, hii: 1.1 };
    } else if (stage === 'c') {
      shared = { bulgeSize: 0.42, armWinding: 0.78, youngStars: 0.75 };
      legacy = { armStrength: 1.2, hii: 1.5 };
    }
  }
  return {
    type,
    shared: { ...MILKY_WAY_GALAXY_PARAMS.shared, ...shared },
    legacy: { ...MILKY_WAY_GALAXY_PARAMS.legacy, ...legacy },
  };
}
