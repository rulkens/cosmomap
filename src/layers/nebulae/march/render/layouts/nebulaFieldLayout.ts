import { bindGroupLayoutOf } from '../../../../../../packages/shared/src/services/gpu/pipelines/bindGroupLayoutOf';
import VERTEX from '../../../../../services/gpu/shaders/nebula/vertex.wesl?static';
import FRAGMENT from '../../../../../services/gpu/shaders/nebula/fragment.wesl?static';

/** `@group(0)`: the view slot's uniforms, the pyramid, its sampler and the jitter mask. */
export const NEBULA_FIELD_LAYOUT = bindGroupLayoutOf([VERTEX, FRAGMENT], 0);
