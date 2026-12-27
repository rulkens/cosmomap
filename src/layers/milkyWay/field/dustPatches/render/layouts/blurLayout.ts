import { bindGroupLayoutOf } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroupLayoutOf';
import SHADER from '../../../../../../services/gpu/shaders/milkyWay/dustPatches/blur.wesl?static';

export const BLUR_LAYOUT = bindGroupLayoutOf(SHADER, 0);
