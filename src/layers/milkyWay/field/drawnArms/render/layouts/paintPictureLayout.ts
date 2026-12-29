import { bindGroupLayoutOf } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroupLayoutOf';
import SHADER from '../../../../../../services/gpu/shaders/milkyWay/drawnArms/paintPicture.wesl?static';

/** One layout for every entry of the module. */
export const PAINT_PICTURE_LAYOUT = bindGroupLayoutOf(SHADER, 0);
