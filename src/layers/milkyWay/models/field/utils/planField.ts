import type { Vec3 } from '../../../../../../packages/shared/src/@types/math/Vec3';
import type { SplatFramePlan } from '../../../splats/@types/SplatFramePlan';
import type { FieldState } from '../stages/@types/FieldState';
import type { SplatTargetId } from '../../../splats/@types/SplatTargetId';
import type { FieldHostTuning } from '../host/@types/FieldHostTuning';
import { planSplatFrame } from '../../../splats/utils/planSplatFrame';

/** The frame's one plan, at the anchor view's eye, over the packed HII segments the stage rows uploaded. */
export function planField(
  state: FieldState,
  tuning: FieldHostTuning,
  targetIds: readonly SplatTargetId[],
  eye: Readonly<Vec3>,
): SplatFramePlan {
  if (!state.committed) throw new Error('planField: the field has not synced yet');
  return planSplatFrame(
    state.committed.model.hiiPack.segments,
    targetIds,
    eye,
    tuning.geometry.outerRadius,
    { gone: tuning.render.youngDiscFadeGone, full: tuning.render.youngDiscFadeFull },
  );
}
