import { bindGroupLayoutOf } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroupLayoutOf';
import SHADER from '../../../../../../services/gpu/shaders/milkyWay/field/mapPreview/dustWhite.wesl?static';

export const MAP_PREVIEW_DUST_WHITE_LAYOUT = bindGroupLayoutOf(SHADER, 0);
