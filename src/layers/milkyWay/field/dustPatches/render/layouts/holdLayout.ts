import { bindGroupLayoutOf } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroupLayoutOf';
import SHADER from '../../../../../../services/gpu/shaders/milkyWay/dustPatches/hold.wesl?static';

/** One layout for every entry of the module. */
export const HOLD_LAYOUT = bindGroupLayoutOf(SHADER, 0);
