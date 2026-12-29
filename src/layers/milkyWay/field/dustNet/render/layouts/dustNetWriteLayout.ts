import { bindGroupLayoutOf } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroupLayoutOf';
import SHADER from '../../../../../../services/gpu/shaders/milkyWay/dustNet/dustNetWrite.wesl?static';

export const DUST_NET_WRITE_LAYOUT = bindGroupLayoutOf(SHADER, 0);
