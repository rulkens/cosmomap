import type { GalaxyBulge } from '../../../@types/galaxy/GalaxyBulge';
import { bulgeHalfLightRadius } from '../../../field/mapModel/utils/bulgeHalfLightRadius';

/**
 * A bulge's shape from `[sigma, share, g-r]` rows in any length unit: shells in its own
 * half-light radius, shares summing to 1, colours about its mean.
 */
export function bulgeShapeOfGuide(
  rows: readonly (readonly [number, number, number])[],
): Pick<GalaxyBulge, 'gr' | 'shells'> & { readonly radius: number } {
  const total = rows.reduce((sum, [, share]) => sum + share, 0);
  const radius = bulgeHalfLightRadius(rows.map(([sigma, share]) => ({ sigma, share })));
  const gr = rows.reduce((sum, [, share, shellGr]) => sum + (share / total) * shellGr, 0);
  return {
    radius,
    gr,
    shells: rows.map(([sigma, share, shellGr]) => ({
      sigma: sigma / radius,
      share: share / total,
      gr: shellGr - gr,
    })),
  };
}
