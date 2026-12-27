import { bindGroupLayoutOf } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroupLayoutOf';
import VS from '../../../../../../services/gpu/shaders/milkyWay/field/mapPreview/vertexDust.wesl?static';
import FS from '../../../../../../services/gpu/shaders/milkyWay/field/mapPreview/dustFragment.wesl?static';

export const MAP_PREVIEW_DUST_LAYOUT = bindGroupLayoutOf([VS, FS], 0);
