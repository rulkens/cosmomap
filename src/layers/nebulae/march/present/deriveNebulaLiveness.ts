import type { FrameView } from '../../../../@types/engine/frame/FrameView';
import type { NebulaeRuntime } from '../../@types/NebulaeRuntime';
import type { NebulaDrawArgs } from '../@types/NebulaDrawArgs';
import { PILLARS_OF_CREATION_ENTRY } from '../../sources/pillars-of-creation';
import { nebulaeRegionPlanner } from '../../volume/plan/nebulaeRegionPlanner';

/**
 * "is there a nebula to draw this frame?", shared by the march, its composite and the
 * accumulation planner, so they cannot disagree. Needs the fade up, a committed pyramid and a
 * settled jitter mask (a failed one marches unjittered).
 */
export function deriveNebulaLiveness(
  runtime: NebulaeRuntime,
  ctx: FrameView,
  fade: number,
): Pick<NebulaDrawArgs, 'volume' | 'region' | 'regionTexture' | 'look'> | null {
  if (fade <= 0) return null;
  const committed = runtime.volume.committed();
  const mask = runtime.jitterMaskSlot.state().kind;
  if (committed === null || (mask !== 'ready' && mask !== 'error')) return null;
  const { id, look } = PILLARS_OF_CREATION_ENTRY;
  // A typed handle only: the result store files a once value by planner name.
  const regions = nebulaeRegionPlanner(runtime);
  return {
    volume: committed.value,
    // PRELUDE plans the region before SCENE, so every view reads this frame's value.
    region: ctx.snapshot.plans.get(regions).draws[id] ?? null,
    regionTexture: runtime.regionTextures.get(id) ?? null,
    look,
  };
}
