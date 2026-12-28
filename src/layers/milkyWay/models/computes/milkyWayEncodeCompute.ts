import type { ContentCompute } from '../../../../@types/engine/frame/ContentCompute';
import type { FrameContentPlanner } from '../../../../@types/engine/frame/FrameContentPlanner';
import type { MilkyWayRuntime } from '../../@types/MilkyWayRuntime';
import type { GalaxyFrame } from '../@types/GalaxyFrame';
import { computeDef } from '../../../../services/engine/frame/computeDef';
import { MILKY_WAY_ENCODE_COMPUTE_NAME } from '../data/milkyWayEncodeComputeName.constants';
import { galaxyViewOf } from '../utils/galaxyViewOf';
import { milkyWayDrawn } from '../utils/milkyWayDrawn';
import { spanTimestampWrites } from '../utils/spanTimestampWrites';

/**
 * Fills the active model's own targets, in EVERY view (dome faces and VR eyes included). Safe
 * with one set of uniform buffers because each view is its own submit, the ordering
 * `aerial-perspective` relies on.
 */
export function milkyWayEncodeCompute(
  runtime: MilkyWayRuntime,
  planner: FrameContentPlanner<GalaxyFrame | null>,
): ContentCompute<'milkyWayDisk'> {
  return computeDef({
    name: MILKY_WAY_ENCODE_COMPUTE_NAME,
    scope: 'perView',
    fade: 'milkyWayDisk',
    // A model hands out a frame only once its pipelines are compiled.
    encodeRenderers: () => ({}),
    encode(encoder, ctx, state, claim, _renderers, fade) {
      const drawn = milkyWayDrawn(runtime, planner, state, ctx, fade);
      if (drawn === null) return;
      drawn.frame.encode(encoder, galaxyViewOf(ctx, drawn.alpha, spanTimestampWrites(claim)));
    },
  });
}
