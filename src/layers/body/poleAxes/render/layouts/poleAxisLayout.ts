import { bindGroupLayoutOf } from '../../../../../../packages/shared/src/services/gpu/pipelines/bindGroupLayoutOf';
import VERTEX from '../../../../../services/gpu/shaders/bodies/poleAxis/vertex.wesl?static';
import FRAGMENT from '../../../../../services/gpu/shaders/bodies/poleAxis/fragment.wesl?static';

export const POLE_AXIS_LAYOUT = bindGroupLayoutOf([VERTEX, FRAGMENT], 0);
