import { BODY_BODY_ROWS } from '../../bodies/bodyBodyRows';
import type { PoleAxisRow } from '../@types/PoleAxisRow';

export const POLE_AXIS_ROWS: readonly PoleAxisRow[] = BODY_BODY_ROWS.flatMap(
  ({ body, position, rotation }) => {
    if (position.kind !== 'orbit' || !('surface' in body)) return [];
    // The authored IAU-pole rows carry no `kind`; the other two arms model no pole of their own.
    if (!rotation || rotation.kind === 'lookAt' || rotation.kind === 'surfaceLocked') return [];
    return [{ id: body.id, radiusM: body.surface.datumRadiusM, color: position.elements.color }];
  },
);
