import type { Tier } from '../../../../../packages/shared/src/@types/data/Tier';
import type { NebulaLook } from '../../../../@types/data/nebula/NebulaLook';
import type { DetailRegionDraw } from '../../../../@types/rendering/DetailRegionDraw';

/**
 * Every input outside the view that the nebula's running mean depends on: a change restarts it.
 * `pipelinesReady` restarts it when the march lands, since the frames before drew nothing.
 */
export function nebulaAccumulationKey(
  tier: Tier,
  pipelinesReady: boolean,
  fade: number,
  volumeStamp: number | null,
  region: DetailRegionDraw | null,
  look: NebulaLook,
): string {
  // The fade is distance-driven and flips by an ulp at rest; 1/1024 is below sight.
  return JSON.stringify([tier, pipelinesReady, Math.round(fade * 1024), volumeStamp, region, look]);
}
