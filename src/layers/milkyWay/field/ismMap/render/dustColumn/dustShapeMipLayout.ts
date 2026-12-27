import { bindGroupLayoutOf } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroupLayoutOf';
import SHADER from '../../../../../../services/gpu/shaders/milkyWay/field/dustShapeBake.wesl?static';

export const DUST_SHAPE_MIP_LAYOUT = bindGroupLayoutOf(SHADER, 0, {}, { entry: 'csMip' });
