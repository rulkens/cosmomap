import type { FrameContentPlanner } from '../../../../@types/engine/frame/FrameContentPlanner';
import type { FrameView } from '../../../../@types/engine/frame/FrameView';
import type { PassState } from '../../../../@types/engine/frame/PassState';
import type { MilkyWayRuntime } from '../../@types/MilkyWayRuntime';
import type { GalaxyFrame } from '../@types/GalaxyFrame';
import { computeTimingSlotName } from '../../../../services/engine/frame/timing/computeTimingSlotName';
import { MILKY_WAY_ENCODE_COMPUTE_NAME } from '../data/milkyWayEncodeComputeName.constants';
import { deriveMilkyWayAlpha } from './deriveMilkyWayAlpha';

/**
 * The ONE gate of the encode and the composite, so the composite never adds a target the encode
 * did not write this frame. Compute-written targets are invisible to `touched`, which is why the
 * DebugPanel toggle `executeFrame` honours for the compute has to be read here too.
 */
export function milkyWayDrawn(
  runtime: MilkyWayRuntime,
  planner: FrameContentPlanner<GalaxyFrame | null>,
  state: PassState,
  ctx: FrameView,
  fade: number,
): { readonly frame: GalaxyFrame; readonly alpha: number } | null {
  const frame = ctx.snapshot.plans.get(planner, ctx);
  if (frame === null) return null;
  const toggle = computeTimingSlotName(MILKY_WAY_ENCODE_COMPUTE_NAME, ctx.id);
  if (state.settings.debug.disabledPasses[toggle] === true) return null;
  const alpha = deriveMilkyWayAlpha(ctx, fade, runtime.pickCode);
  return alpha === null ? null : { frame, alpha };
}
