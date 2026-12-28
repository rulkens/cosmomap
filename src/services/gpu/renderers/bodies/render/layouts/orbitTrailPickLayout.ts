import { bindGroupLayoutOf } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroupLayoutOf';
import VERTEX from '../../../../shaders/bodies/orbitTrail/vertexPick.wesl?static';
import FRAGMENT from '../../../../shaders/bodies/orbitTrail/fragmentPick.wesl?static';

export const ORBIT_TRAIL_PICK_LAYOUT = bindGroupLayoutOf([VERTEX, FRAGMENT], 0);
