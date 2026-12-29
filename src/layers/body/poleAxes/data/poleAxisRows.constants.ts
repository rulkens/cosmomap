import type { Vec2 } from '../../../../../packages/shared/src/@types/math/Vec2';
import { SCENE_RINGS } from '../../../../data/bodies/sceneRings';
import { SCALE_UNITS } from '../../../../data/scaleUnits';
import { BODY_BODY_ROWS } from '../../bodies/bodyBodyRows';
import type { PoleAxisRow } from '../@types/PoleAxisRow';
import { POLE_AXIS_REACH_RADII } from './poleAxisReachRadii.constants';

export const POLE_AXIS_ROWS: readonly PoleAxisRow[] = BODY_BODY_ROWS.flatMap(
  ({ body, position, rotation }) => {
    if (position.kind !== 'orbit' || !('surface' in body)) return [];
    // The authored IAU-pole rows carry no `kind`; the other two arms model no pole of their own.
    if (!rotation || rotation.kind === 'lookAt' || rotation.kind === 'surfaceLocked') return [];
    const radiusM = body.surface.datumRadiusM;
    // The ring table is in km, the body in metres.
    const halfLengthKm = POLE_AXIS_REACH_RADII * radiusM * SCALE_UNITS.M_TO_KM;
    const ring = SCENE_RINGS.find((r) => r.bodyId === body.id);
    const ringRadii: Vec2 = ring
      ? [ring.innerRadiusKm / halfLengthKm, ring.outerRadiusKm / halfLengthKm]
      : [0, 0];
    return [{ id: body.id, radiusM, color: position.elements.color, ringRadii }];
  },
);
