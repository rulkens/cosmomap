import type { SplatTarget } from '../@types/SplatTarget';
import type { SplatTargetId } from '../@types/SplatTargetId';
import type { SplatRenderTargets } from '../@types/SplatRenderTargets';

/**
 * A planned target, by id. The plan lists only the targets the model plans
 * with, so a miss is a wiring bug and throws
 * rather than silently skipping a pass and its timing tick.
 */
export function splatTargetOf(targets: SplatRenderTargets, id: SplatTargetId): SplatTarget {
  const target = targets[id];
  if (!target) throw new Error(`field target '${id}' is planned but not allocated`);
  return target;
}
