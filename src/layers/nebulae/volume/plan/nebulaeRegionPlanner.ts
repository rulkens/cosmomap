import { createDetailRegionPlanner } from '../../../../services/loading/volume/detailRegion/plan/createDetailRegionPlanner';
import type { NebulaId } from '../../@types/NebulaId';
import type { NebulaeRuntime } from '../../@types/NebulaeRuntime';
import { NEBULA_SOURCE_ROWS } from '../../sources/nebulaSourceRows';
import { NEBULA_TARGET_SCALE } from '../../march/data/nebulaTargetScale.constants';
import { NEBULA_REGION_BRICKS_BY_TIER } from '../data/nebulaRegionBricksByTier.constants';

/** The nebula Layer's wiring of the core detail-region planner: the region streams while the
 *  Layer is faded in and its pyramid committed. */
export function nebulaeRegionPlanner(runtime: NebulaeRuntime) {
  return createDetailRegionPlanner<NebulaId, 'nebulae'>({
    name: 'nebulae-region',
    fade: 'nebulae',
    rows: NEBULA_SOURCE_ROWS,
    host: () => runtime.regions,
    wants: (_id, _state, _snapshot, fade) => fade > 0 && runtime.volume.committed() !== null,
    targetScale: () => NEBULA_TARGET_SCALE,
    bricksByTier: NEBULA_REGION_BRICKS_BY_TIER,
  });
}
