import { bindGroupLayoutOf } from '../../../../../../packages/shared/src/services/gpu/pipelines/bindGroupLayoutOf';
import VERTEX from '../../../../../services/gpu/shaders/nebula/vertex.wesl?static';
import FRAGMENT from '../../../../../services/gpu/shaders/nebula/fragment.wesl?static';

/** `@group(1)`: the detail region's box, texture and sampler. */
export const NEBULA_REGION_LAYOUT = bindGroupLayoutOf([VERTEX, FRAGMENT], 1);
