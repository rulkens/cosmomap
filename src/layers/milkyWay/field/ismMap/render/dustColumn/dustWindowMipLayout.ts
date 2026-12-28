import { bindGroupLayoutOf } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroupLayoutOf';
import SHADER from '../../../../../../services/gpu/shaders/milkyWay/field/dustWindowBake.wesl?static';

export const DUST_WINDOW_MIP_LAYOUT = bindGroupLayoutOf(SHADER, 0, {}, { entry: 'csMip' });
