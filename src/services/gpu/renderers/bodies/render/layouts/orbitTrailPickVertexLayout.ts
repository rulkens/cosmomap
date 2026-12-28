import { vertexLayoutOf } from '../../../../../../../packages/shared/src/services/gpu/pipelines/vertexLayoutOf';
import VERTEX from '../../../../shaders/bodies/orbitTrail/vertexPick.wesl?static';

/** Per-instance attributes only: the visual trail's record, then the pick's id and hit reach. */
export const ORBIT_TRAIL_PICK_VERTEX_LAYOUT = [
  vertexLayoutOf(VERTEX, 'vsPick', { stepMode: 'instance' }),
] as const;
