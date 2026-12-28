import { sceneBodyPickId } from '../../../../utils/picking/sceneBodyPickId';
import { bodyCodeOf } from '../../selection/present/bodyCodeOf';
import { BODY_TRAIL_ELEMENTS } from '../data/bodyTrailElements';
import type { BodyRuntime } from '../../@types/BodyRuntime';
import type { SceneBodyId } from '../../../../@types/scene/SceneBodyId';

/** The pick id of each body trail row's body, the same word its sphere or glint stamps. */
export function bodyTrailPickIds(
  pickCodes: BodyRuntime['pickCodes'],
): ReadonlyMap<SceneBodyId, number> {
  const codeOf = bodyCodeOf(pickCodes);
  return new Map(
    BODY_TRAIL_ELEMENTS.flatMap(({ id }) => {
      const pickId = sceneBodyPickId(id, codeOf);
      return pickId === null ? [] : [[id, pickId] as const];
    }),
  );
}
