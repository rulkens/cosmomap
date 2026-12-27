import type { Vec3 } from '../../../../../../../packages/shared/src/@types/math/Vec3';
import { unitsOfKpc } from '../../../../../../utils/galaxy/unitsOfKpc';
import type { FieldFramePlan } from '../../../@types/FieldFramePlan';
import type { FieldTargetId } from '../../../@types/FieldTargetId';
import { FIELD_CALIBRATION } from '../../../data/fieldCalibration';
import { planFieldFrame } from '../../../host/utils/planFieldFrame';
import type { MapState } from '../../@types/MapState';

/** `planField`, for Map. It has no young tier, so the disc fade's band decides nothing. */
export function planMap(
  map: MapState,
  targetIds: readonly FieldTargetId[],
  eye: Readonly<Vec3>,
): FieldFramePlan {
  if (!map.committed) throw new Error('planMap: Map has not synced yet');
  const { input, model } = map.committed;
  const { youngDiscFadeGone: gone, youngDiscFadeFull: full } = FIELD_CALIBRATION.render;
  const outerRadius = unitsOfKpc(input.galaxy.radiusKpc);
  return planFieldFrame(model.knots.segments, targetIds, eye, outerRadius, { gone, full });
}
