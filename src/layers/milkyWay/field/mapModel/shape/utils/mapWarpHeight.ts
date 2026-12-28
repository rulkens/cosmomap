import type { GalaxyDescription } from '../../../../../../@types/galaxy/GalaxyDescription';
import { warpRise } from '../../../mixture/utils/warpRise';

/** Map's warp: `warpHeight` with straight tips past the disc's edge, as its shaders draw it. */
export function mapWarpHeight(
  radius: number,
  azimuth: number,
  geometry: GalaxyDescription,
): number {
  const { warpStrength, warpTwist, warpStartRadius, outerRadius } = geometry;
  if (warpStrength <= 0 || radius <= warpStartRadius) return 0;
  const rel = (radius - warpStartRadius) / Math.max(1e-4, outerRadius - warpStartRadius);
  const node = warpTwist * rel;
  return warpStrength * outerRadius * 0.4 * warpRise(rel) * Math.sin(azimuth - node);
}
