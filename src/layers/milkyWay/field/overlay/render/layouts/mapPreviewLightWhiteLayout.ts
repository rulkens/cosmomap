import { bindGroupLayoutOf } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroupLayoutOf';
import SHADER from '../../../../../../services/gpu/shaders/milkyWay/field/mapPreview/lightWhite.wesl?static';

export const MAP_PREVIEW_LIGHT_WHITE_LAYOUT = bindGroupLayoutOf(SHADER, 0);
