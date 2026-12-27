import type { GalaxyDiscWarp } from '../../../../@types/galaxy/GalaxyDiscWarp';
import { warpRise } from '../../../mixture/utils/warpRise';

/**
 * The steepest the warped mid-plane gets out to `mapRadius`, as rise over run: a ray
 * that climbs faster meets it exactly once. Bounds the gradient of `warpHeight`, whose
 * radial and round parts both peak at the rim.
 */
export function mapWarpSlope(warp: GalaxyDiscWarp, outerRadius: number, mapRadius: number): number {
  const start = warp.start * outerRadius;
  const span = Math.max(1e-4, outerRadius - start);
  const edge = Math.max(mapRadius - start, 0) / span;
  const amplitude = Math.max(warp.height, 0) * outerRadius;
  const radial =
    (amplitude / span) * Math.hypot(2 * Math.min(edge, 1), warp.twist * warpRise(edge));
  const round = (amplitude * warpRise(edge)) / mapRadius;
  return Math.hypot(radial, round);
}
